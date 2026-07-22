import { eq, and, or, like, desc, asc, sql, gt, lte } from 'drizzle-orm';
import { db } from '@/db/client';
import { products, stockMovements, type NewProduct } from '@/db/schema';
import { uuid } from '@/lib/uuid';

export type StockFilter = 'all' | 'in_stock' | 'low' | 'out';
export type ProductSort = 'name' | 'price' | 'stock';

export interface ProductListParams {
  search?: string;
  categoryId?: string | null;
  stockFilter?: StockFilter;
  sort?: ProductSort;
  includeInactive?: boolean;
}

export async function getAllProducts(params: ProductListParams = {}) {
  const { search, categoryId, stockFilter = 'all', sort = 'name', includeInactive = false } =
    params;

  const conditions = [];
  if (!includeInactive) conditions.push(eq(products.isActive, true));
  if (categoryId) conditions.push(eq(products.categoryId, categoryId));
  if (search) {
    const term = `%${search}%`;
    conditions.push(
      or(like(products.name, term), like(products.sku, term), like(products.barcode, term)),
    );
  }
  if (stockFilter === 'out') conditions.push(lte(products.stockQuantity, 0));
  if (stockFilter === 'low') {
    conditions.push(
      and(gt(products.stockQuantity, 0), sql`${products.stockQuantity} <= ${products.lowStockAlert}`),
    );
  }
  if (stockFilter === 'in_stock') {
    conditions.push(sql`${products.stockQuantity} > ${products.lowStockAlert}`);
  }

  const orderBy =
    sort === 'price'
      ? asc(products.sellingPrice)
      : sort === 'stock'
        ? desc(products.stockQuantity)
        : asc(products.name);

  return db
    .select()
    .from(products)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(orderBy);
}

export async function getProductById(id: string) {
  return db.select().from(products).where(eq(products.id, id)).get();
}

export async function getProductByBarcode(barcode: string) {
  return db.select().from(products).where(eq(products.barcode, barcode)).get();
}

export async function getLowStockProducts() {
  return db
    .select()
    .from(products)
    .where(
      and(
        eq(products.isActive, true),
        gt(products.stockQuantity, 0),
        sql`${products.stockQuantity} <= ${products.lowStockAlert}`,
      ),
    )
    .orderBy(asc(products.stockQuantity));
}

export async function getNextSku(): Promise<string> {
  const count = await db.select({ count: sql<number>`count(*)` }).from(products).get();
  const next = (count?.count ?? 0) + 1;
  return `SKU-${String(next).padStart(3, '0')}`;
}

/** Creates a product and, if it has opening stock, an 'opening' stock movement. */
export async function createProduct(
  data: Omit<NewProduct, 'id' | 'createdAt' | 'updatedAt'>,
) {
  const now = Date.now();
  const id = uuid();
  const product = await db
    .insert(products)
    .values({ id, createdAt: now, updatedAt: now, ...data })
    .returning()
    .get();

  const opening = data.stockQuantity ?? 0;
  if (opening !== 0) {
    await db.insert(stockMovements).values({
      id: uuid(),
      productId: id,
      type: 'opening',
      quantityChange: opening,
      quantityAfter: opening,
      referenceType: 'manual',
      referenceId: null,
      unitCost: data.costPrice ?? 0,
      note: 'Opening stock',
      createdAt: now,
    });
  }

  return product;
}

export async function updateProduct(id: string, data: Partial<NewProduct>) {
  return db
    .update(products)
    .set({ ...data, updatedAt: Date.now() })
    .where(eq(products.id, id))
    .returning()
    .get();
}

export async function deactivateProduct(id: string) {
  return db
    .update(products)
    .set({ isActive: false, updatedAt: Date.now() })
    .where(eq(products.id, id))
    .returning()
    .get();
}

export async function reactivateProduct(id: string) {
  return db
    .update(products)
    .set({ isActive: true, updatedAt: Date.now() })
    .where(eq(products.id, id))
    .returning()
    .get();
}

export type AdjustmentType = 'add' | 'remove' | 'set';
export type AdjustmentReason = 'manual' | 'damage' | 'return' | 'correction';

/** Applies a stock adjustment and records an immutable stockMovements entry. Never edits history. */
export async function adjustStock(params: {
  productId: string;
  type: AdjustmentType;
  quantity: number;
  reason: AdjustmentReason;
  note?: string;
}) {
  const { productId, type, quantity, reason, note } = params;
  const product = await getProductById(productId);
  if (!product) throw new Error('Product not found');

  let quantityAfter: number;
  let quantityChange: number;
  if (type === 'add') {
    quantityChange = Math.abs(quantity);
    quantityAfter = product.stockQuantity + quantityChange;
  } else if (type === 'remove') {
    quantityChange = -Math.abs(quantity);
    quantityAfter = product.stockQuantity + quantityChange;
  } else {
    quantityAfter = quantity;
    quantityChange = quantityAfter - product.stockQuantity;
  }

  const now = Date.now();
  await db
    .update(products)
    .set({ stockQuantity: quantityAfter, updatedAt: now })
    .where(eq(products.id, productId));

  await db.insert(stockMovements).values({
    id: uuid(),
    productId,
    type: 'adjustment',
    quantityChange,
    quantityAfter,
    referenceType: 'manual',
    referenceId: null,
    unitCost: product.costPrice,
    note: note ?? reason,
    createdAt: now,
  });

  return getProductById(productId);
}

export async function getStockMovements(productId: string, limit = 10) {
  return db
    .select()
    .from(stockMovements)
    .where(eq(stockMovements.productId, productId))
    .orderBy(desc(stockMovements.createdAt))
    .limit(limit);
}
