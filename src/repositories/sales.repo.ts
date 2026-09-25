import { eq, desc, and, gte, lte, sql } from 'drizzle-orm';
import { db } from '@/db/client';
import { sales, saleItems, products, stockMovements, customers, payments, type NewSale } from '@/db/schema';
import { uuid } from '@/lib/uuid';
import { getSetting, SETTINGS_KEYS } from '@/repositories/settings.repo';

export interface CartLine {
  productId: string;
  productName: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  costPrice: number;
  discountAmount?: number;
}

export interface CreateSaleParams {
  type: 'walkin' | 'b2b';
  customerId?: string | null;
  customerName?: string;
  items: CartLine[];
  discountType?: 'amount' | 'percent';
  discountValue?: number;
  taxRate?: number;
  paymentMethod: 'cash' | 'card' | 'transfer' | 'credit';
  amountPaid: number;
  notes?: string;
}

async function getNextSaleNumber(): Promise<string> {
  const date = new Date();
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);

  const yy = String(date.getFullYear()).slice(-2);
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const dateStr = `${yy}${mm}${dd}`;

  const counterSetting = await getSetting(SETTINGS_KEYS.counterNumber);
  const counterNum = counterSetting && parseInt(counterSetting, 10) > 0 ? parseInt(counterSetting, 10) : 0;

  const prefix = counterNum > 0
    ? `SALE-${dateStr}-${counterNum}`
    : `SALE-${dateStr}-`;

  const row = await db
    .select({ count: sql<number>`count(*)` })
    .from(sales)
    .where(
      and(
        gte(sales.createdAt, startOfDay.getTime()),
        sql`${sales.saleNumber} LIKE ${prefix + '%'}`
      )
    )
    .get();

  let nextSeq = (row?.count ?? 0) + 1;
  let candidate = counterNum > 0
    ? `SALE-${dateStr}-${counterNum}${String(nextSeq).padStart(3, '0')}`
    : `SALE-${dateStr}-${String(nextSeq).padStart(4, '0')}`;

  // Collision guard: ensure uniqueness
  let exists = await db.select({ id: sales.id }).from(sales).where(eq(sales.saleNumber, candidate)).get();
  while (exists) {
    nextSeq++;
    candidate = counterNum > 0
      ? `SALE-${dateStr}-${counterNum}${String(nextSeq).padStart(3, '0')}`
      : `SALE-${dateStr}-${String(nextSeq).padStart(4, '0')}`;
    exists = await db.select({ id: sales.id }).from(sales).where(eq(sales.saleNumber, candidate)).get();
  }

  return candidate;
}

function computeTotals(items: CartLine[], discountType: 'amount' | 'percent', discountValue: number, taxRate: number) {
  const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity - (i.discountAmount ?? 0), 0);
  const discountAmount = discountType === 'percent' ? (subtotal * discountValue) / 100 : discountValue;
  const taxableAmount = subtotal - discountAmount;
  const taxAmount = (taxableAmount * taxRate) / 100;
  const total = taxableAmount + taxAmount;
  return { subtotal, discountAmount, taxAmount, total };
}

/**
 * Creates a sale (walk-in or B2B), its line items, deducts stock for each
 * product, and writes a stockMovements audit record per item — all in a
 * single transaction so a failure never leaves stock partially deducted.
 */
export async function createSale(params: CreateSaleParams) {
  const {
    type,
    customerId = null,
    customerName = 'Walk-in',
    items,
    discountType = 'amount',
    discountValue = 0,
    taxRate = 0,
    paymentMethod,
    amountPaid,
    notes,
  } = params;

  const { subtotal, discountAmount, taxAmount, total } = computeTotals(
    items,
    discountType,
    discountValue,
    taxRate,
  );
  const changeAmount = paymentMethod === 'credit' ? 0 : Math.max(0, amountPaid - total);
  const status = paymentMethod === 'credit' ? 'credit' : 'completed';
  const now = Date.now();
  const saleId = uuid();
  const saleNumber = await getNextSaleNumber();

  return db.transaction(async (tx) => {
    const sale = await tx
      .insert(sales)
      .values({
        id: saleId,
        saleNumber,
        type,
        customerId,
        customerName: type === 'b2b' ? customerName : 'Walk-in',
        subtotal,
        discountType,
        discountValue,
        discountAmount,
        taxRate,
        taxAmount,
        total,
        paymentMethod,
        amountPaid,
        changeAmount,
        status,
        notes: notes ?? null,
        createdAt: now,
        updatedAt: now,
      } satisfies NewSale)
      .returning()
      .get();

    for (const item of items) {
      await tx.insert(saleItems).values({
        id: uuid(),
        saleId,
        productId: item.productId,
        productName: item.productName,
        unit: item.unit,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        costPrice: item.costPrice,
        discountAmount: item.discountAmount ?? 0,
        total: item.unitPrice * item.quantity - (item.discountAmount ?? 0),
      });

      const product = await tx.select().from(products).where(eq(products.id, item.productId)).get();
      if (!product) continue;
      const quantityAfter = product.stockQuantity - item.quantity;

      await tx
        .update(products)
        .set({ stockQuantity: quantityAfter, updatedAt: now })
        .where(eq(products.id, item.productId));

      await tx.insert(stockMovements).values({
        id: uuid(),
        productId: item.productId,
        type: 'sale',
        quantityChange: -item.quantity,
        quantityAfter,
        referenceType: 'sale',
        referenceId: saleId,
        unitCost: item.costPrice,
        note: `Sale ${saleNumber}`,
        createdAt: now,
      });
    }

    if (type === 'b2b' && customerId) {
      if (paymentMethod === 'credit') {
        const customer = await tx.select().from(customers).where(eq(customers.id, customerId)).get();
        if (customer) {
          await tx
            .update(customers)
            .set({ balance: customer.balance - total, updatedAt: now })
            .where(eq(customers.id, customerId));
        }
      } else if (amountPaid > 0) {
        // Paid in full (or in part) at time of sale — record it in the
        // payments ledger so customer statements (PRD §9.7) net correctly
        // regardless of whether payment happened at sale time or later.
        await tx.insert(payments).values({
          id: uuid(),
          partyType: 'customer',
          partyId: customerId,
          amount: amountPaid,
          method: paymentMethod,
          referenceType: 'sale',
          referenceId: saleId,
          note: `Payment at sale ${saleNumber}`,
          date: now,
          createdAt: now,
        });
      }
    }

    return sale;
  });
}

export async function getSaleById(id: string) {
  const sale = await db.select().from(sales).where(eq(sales.id, id)).get();
  if (!sale) return null;
  const items = await db.select().from(saleItems).where(eq(saleItems.saleId, id));
  return { ...sale, items };
}

export interface SaleListParams {
  type?: 'walkin' | 'b2b';
  fromDate?: number;
  toDate?: number;
  limit?: number;
  search?: string;
  offset?: number;
}

export async function getAllSales(params: SaleListParams = {}) {
  const { type, fromDate, toDate, limit } = params;
  const conditions = [];
  if (type) conditions.push(eq(sales.type, type));
  if (fromDate) conditions.push(gte(sales.createdAt, fromDate));
  if (toDate) conditions.push(lte(sales.createdAt, toDate));

  const query = db
    .select()
    .from(sales)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(sales.createdAt));

  return limit ? query.limit(limit) : query;
}

export async function getSalesPaginated(params: SaleListParams = {}) {
  const { type, search, fromDate, toDate, limit = 30, offset = 0 } = params;
  const conditions = [];
  if (type) conditions.push(eq(sales.type, type));
  if (fromDate) conditions.push(gte(sales.createdAt, fromDate));
  if (toDate) conditions.push(lte(sales.createdAt, toDate));
  if (search && search.trim()) {
    const q = `%${search.trim().toLowerCase()}%`;
    conditions.push(
      sql`(lower(${sales.saleNumber}) LIKE ${q} OR lower(coalesce(${sales.customerName}, '')) LIKE ${q} OR lower(${sales.status}) LIKE ${q})`
    );
  }

  const whereClause = conditions.length ? and(...conditions) : undefined;

  const items = await db
    .select()
    .from(sales)
    .where(whereClause)
    .orderBy(desc(sales.createdAt))
    .limit(limit)
    .offset(offset);

  const countRow = await db
    .select({ count: sql<number>`count(*)` })
    .from(sales)
    .where(whereClause)
    .get();

  const totalCount = countRow?.count ?? 0;

  return {
    items,
    totalCount,
    hasMore: offset + items.length < totalCount,
  };
}

export async function getRecentSales(limit = 5) {
  return db.select().from(sales).orderBy(desc(sales.createdAt)).limit(limit);
}

export async function getTodaySalesSummary() {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const rows = await db
    .select()
    .from(sales)
    .where(gte(sales.createdAt, startOfDay.getTime()));

  const totalSales = rows.reduce((sum, s) => sum + s.total, 0);
  const totalCount = rows.length;
  return { totalSales, totalCount };
}

export async function recordPayment(saleId: string, amount: number, method: string = 'cash') {
  const sale = await getSaleById(saleId);
  if (!sale) throw new Error('Sale not found');
  const now = Date.now();
  const newAmountPaid = sale.amountPaid + amount;
  const newStatus = newAmountPaid >= sale.total ? 'completed' : 'credit';

  await db
    .update(sales)
    .set({ amountPaid: newAmountPaid, status: newStatus, updatedAt: now })
    .where(eq(sales.id, saleId));

  if (sale.customerId) {
    const customer = await db.select().from(customers).where(eq(customers.id, sale.customerId)).get();
    if (customer) {
      await db
        .update(customers)
        .set({ balance: customer.balance + amount, updatedAt: now })
        .where(eq(customers.id, sale.customerId));
    }

    await db.insert(payments).values({
      id: uuid(),
      partyType: 'customer',
      partyId: sale.customerId,
      amount,
      method,
      referenceType: 'sale',
      referenceId: saleId,
      note: `Payment against ${sale.saleNumber}`,
      date: now,
      createdAt: now,
    });
  }

  return getSaleById(saleId);
}

/**
 * Refund a sale — OI-06 resolved as "simple void + restock" rather than a
 * full returns module (partial-line returns, restocking fees, exchange for
 * a different item, etc.). This reverses every line's stock, records a
 * `return` stockMovements entry per item, marks the sale `refunded`, and —
 * for a B2B sale — reverses whatever the sale had done to the customer's
 * balance (credit sales: removes the debt they'd have owed; paid sales:
 * adds back what they're now owed as a refund credit). Cash-in-hand refund
 * handling (actually giving money back) is a real-world action outside the
 * app's scope, same as the PRD's walk-in cash drawer isn't modeled either.
 */
export async function refundSale(saleId: string) {
  const sale = await getSaleById(saleId);
  if (!sale) throw new Error('Sale not found');
  if (sale.status === 'refunded') throw new Error('Sale already refunded');

  const now = Date.now();

  return db.transaction(async (tx) => {
    for (const item of sale.items) {
      if (!item.productId) continue;
      const product = await tx.select().from(products).where(eq(products.id, item.productId)).get();
      if (!product) continue;
      const quantityAfter = product.stockQuantity + item.quantity;

      await tx
        .update(products)
        .set({ stockQuantity: quantityAfter, updatedAt: now })
        .where(eq(products.id, item.productId));

      await tx.insert(stockMovements).values({
        id: uuid(),
        productId: item.productId,
        type: 'return',
        quantityChange: item.quantity,
        quantityAfter,
        referenceType: 'sale',
        referenceId: saleId,
        unitCost: item.costPrice,
        note: `Refund of ${sale.saleNumber}`,
        createdAt: now,
      });
    }

    await tx.update(sales).set({ status: 'refunded', updatedAt: now }).where(eq(sales.id, saleId));

    if (sale.customerId) {
      const customer = await tx.select().from(customers).where(eq(customers.id, sale.customerId)).get();
      if (customer) {
        // Credit sale: they owed sale.total, refunding removes that debt.
        // Paid sale: they're now owed sale.amountPaid back as a credit.
        const balanceChange = sale.status === 'credit' ? sale.total : sale.amountPaid;
        await tx
          .update(customers)
          .set({ balance: customer.balance + balanceChange, updatedAt: now })
          .where(eq(customers.id, sale.customerId));
      }
    }

    return getSaleById(saleId);
  });
}
