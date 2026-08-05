import { eq, or, like, desc, asc } from 'drizzle-orm';
import { db } from '@/db/client';
import { suppliers, purchases, payments, type NewSupplier } from '@/db/schema';
import { uuid } from '@/lib/uuid';

export async function getAllSuppliers(params: { search?: string } = {}) {
  const { search } = params;
  const term = search ? `%${search}%` : undefined;

  return db
    .select()
    .from(suppliers)
    .where(term ? or(like(suppliers.name, term), like(suppliers.phone, term)) : undefined)
    .orderBy(asc(suppliers.name));
}

export async function getSupplierById(id: string) {
  const result = db.select().from(suppliers).where(eq(suppliers.id, id)).get();
  return result ?? null;
}

export async function createSupplier(data: Omit<NewSupplier, 'id' | 'createdAt' | 'updatedAt' | 'balance'>) {
  const now = Date.now();
  return db
    .insert(suppliers)
    .values({ id: uuid(), createdAt: now, updatedAt: now, balance: 0, ...data })
    .returning()
    .get();
}

export async function updateSupplier(id: string, data: Partial<NewSupplier>) {
  return db
    .update(suppliers)
    .set({ ...data, updatedAt: Date.now() })
    .where(eq(suppliers.id, id))
    .returning()
    .get();
}

export async function deleteSupplier(id: string) {
  return db.delete(suppliers).where(eq(suppliers.id, id)).run();
}

export async function getSupplierPurchases(supplierId: string) {
  return db
    .select()
    .from(purchases)
    .where(eq(purchases.supplierId, supplierId))
    .orderBy(desc(purchases.createdAt));
}

export async function getSupplierPayments(supplierId: string) {
  return db
    .select()
    .from(payments)
    .where(eq(payments.partyId, supplierId))
    .orderBy(desc(payments.date));
}

/** Records a payment we make to a supplier (PRD §9.8 "Record Payment to Supplier"). Reduces what we owe. */
export async function recordSupplierPayment(params: {
  supplierId: string;
  amount: number;
  method: string;
  note?: string;
}) {
  const { supplierId, amount, method, note } = params;
  const now = Date.now();
  const supplier = await getSupplierById(supplierId);
  if (!supplier) throw new Error('Supplier not found');

  await db.insert(payments).values({
    id: uuid(),
    partyType: 'supplier',
    partyId: supplierId,
    amount,
    method,
    referenceType: 'standalone',
    referenceId: null,
    note: note ?? null,
    date: now,
    createdAt: now,
  });

  await db
    .update(suppliers)
    .set({ balance: supplier.balance - amount, updatedAt: now })
    .where(eq(suppliers.id, supplierId));

  return getSupplierById(supplierId);
}
