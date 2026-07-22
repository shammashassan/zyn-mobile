import { eq, desc, sql } from 'drizzle-orm';
import { db } from '@/db/client';
import {
  purchases,
  purchaseItems,
  products,
  stockMovements,
  suppliers,
  payments,
  type NewPurchase,
} from '@/db/schema';
import { uuid } from '@/lib/uuid';

export interface PurchaseLine {
  productId: string;
  productName: string;
  unit: string;
  quantity: number;
  unitCost: number;
}

export interface CreatePurchaseParams {
  supplierId: string;
  supplierName: string;
  items: PurchaseLine[];
  discountAmount?: number;
  taxAmount?: number;
  paymentMethod: 'cash' | 'card' | 'transfer' | 'credit';
  amountPaid: number;
  notes?: string;
}

async function getNextPurchaseNumber(): Promise<string> {
  const row = await db.select({ count: sql<number>`count(*)` }).from(purchases).get();
  const next = (row?.count ?? 0) + 1;
  return `PO-${String(next).padStart(5, '0')}`;
}

/**
 * Creates a purchase, its line items, updates stock quantity AND cost price
 * for each product (OI-03: resolved as "latest price", not weighted average,
 * per Phase 1's documented decision), and writes a stockMovements audit
 * record per item — all inside one transaction.
 */
export async function createPurchase(params: CreatePurchaseParams) {
  const {
    supplierId,
    supplierName,
    items,
    discountAmount = 0,
    taxAmount = 0,
    paymentMethod,
    amountPaid,
    notes,
  } = params;

  const subtotal = items.reduce((sum, i) => sum + i.unitCost * i.quantity, 0);
  const total = subtotal - discountAmount + taxAmount;
  const status = paymentMethod === 'credit' ? 'credit' : amountPaid >= total ? 'received' : 'partial';
  const now = Date.now();
  const purchaseId = uuid();
  const purchaseNumber = await getNextPurchaseNumber();

  return db.transaction(async (tx) => {
    const purchase = await tx
      .insert(purchases)
      .values({
        id: purchaseId,
        purchaseNumber,
        supplierId,
        supplierName,
        subtotal,
        discountAmount,
        taxAmount,
        total,
        paymentMethod,
        amountPaid,
        status,
        notes: notes ?? null,
        createdAt: now,
        updatedAt: now,
      } satisfies NewPurchase)
      .returning()
      .get();

    for (const item of items) {
      await tx.insert(purchaseItems).values({
        id: uuid(),
        purchaseId,
        productId: item.productId,
        productName: item.productName,
        unit: item.unit,
        quantity: item.quantity,
        unitCost: item.unitCost,
        total: item.unitCost * item.quantity,
      });

      const product = await tx.select().from(products).where(eq(products.id, item.productId)).get();
      if (!product) continue;
      const quantityAfter = product.stockQuantity + item.quantity;

      await tx
        .update(products)
        .set({ stockQuantity: quantityAfter, costPrice: item.unitCost, updatedAt: now })
        .where(eq(products.id, item.productId));

      await tx.insert(stockMovements).values({
        id: uuid(),
        productId: item.productId,
        type: 'purchase',
        quantityChange: item.quantity,
        quantityAfter,
        referenceType: 'purchase',
        referenceId: purchaseId,
        unitCost: item.unitCost,
        note: `Purchase ${purchaseNumber}`,
        createdAt: now,
      });
    }

    if (paymentMethod === 'credit' || amountPaid < total) {
      const supplier = await tx.select().from(suppliers).where(eq(suppliers.id, supplierId)).get();
      if (supplier) {
        const owed = total - amountPaid;
        await tx
          .update(suppliers)
          .set({ balance: supplier.balance + owed, updatedAt: now })
          .where(eq(suppliers.id, supplierId));
      }
    }

    if (amountPaid > 0) {
      await tx.insert(payments).values({
        id: uuid(),
        partyType: 'supplier',
        partyId: supplierId,
        amount: amountPaid,
        method: paymentMethod === 'credit' ? 'cash' : paymentMethod,
        referenceType: 'purchase',
        referenceId: purchaseId,
        note: `Payment at purchase ${purchaseNumber}`,
        date: now,
        createdAt: now,
      });
    }

    return purchase;
  });
}

export async function getPurchaseById(id: string) {
  const purchase = await db.select().from(purchases).where(eq(purchases.id, id)).get();
  if (!purchase) return null;
  const items = await db.select().from(purchaseItems).where(eq(purchaseItems.purchaseId, id));
  return { ...purchase, items };
}

export async function getAllPurchases() {
  return db.select().from(purchases).orderBy(desc(purchases.createdAt));
}
