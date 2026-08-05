import { eq, or, like, desc, asc } from 'drizzle-orm';
import { db } from '@/db/client';
import { customers, sales, payments, type NewCustomer } from '@/db/schema';
import { uuid } from '@/lib/uuid';

export type CustomerSort = 'name' | 'balance';

export async function getAllCustomers(params: { search?: string; sort?: CustomerSort } = {}) {
  const { search, sort = 'name' } = params;
  const term = search ? `%${search}%` : undefined;

  return db
    .select()
    .from(customers)
    .where(term ? or(like(customers.name, term), like(customers.phone, term)) : undefined)
    .orderBy(sort === 'balance' ? desc(customers.balance) : asc(customers.name));
}

export async function getCustomerById(id: string) {
  const result = db.select().from(customers).where(eq(customers.id, id)).get();
  return result ?? null;
}

export async function createCustomer(data: Omit<NewCustomer, 'id' | 'createdAt' | 'updatedAt' | 'balance'>) {
  const now = Date.now();
  return db
    .insert(customers)
    .values({ id: uuid(), createdAt: now, updatedAt: now, balance: 0, ...data })
    .returning()
    .get();
}

export async function updateCustomer(id: string, data: Partial<NewCustomer>) {
  return db
    .update(customers)
    .set({ ...data, updatedAt: Date.now() })
    .where(eq(customers.id, id))
    .returning()
    .get();
}

export async function deleteCustomer(id: string) {
  return db.delete(customers).where(eq(customers.id, id)).run();
}

export async function getCustomerSales(customerId: string) {
  return db
    .select()
    .from(sales)
    .where(eq(sales.customerId, customerId))
    .orderBy(desc(sales.createdAt));
}

export async function getCustomerPayments(customerId: string) {
  return db
    .select()
    .from(payments)
    .where(eq(payments.partyId, customerId))
    .orderBy(desc(payments.date));
}

export async function getCustomerStats(customerId: string) {
  const rows = await getCustomerSales(customerId);
  const totalPurchases = rows.reduce((sum, s) => sum + s.total, 0);
  const lastPurchase = rows[0]?.createdAt ?? null;
  return { totalPurchases, orderCount: rows.length, lastPurchase };
}

/** Records a standalone payment against a customer's balance (PRD §9.7 "Record Payment"). */
export async function recordCustomerPayment(params: {
  customerId: string;
  amount: number;
  method: string;
  note?: string;
}) {
  const { customerId, amount, method, note } = params;
  const now = Date.now();
  const customer = await getCustomerById(customerId);
  if (!customer) throw new Error('Customer not found');

  await db.insert(payments).values({
    id: uuid(),
    partyType: 'customer',
    partyId: customerId,
    amount,
    method,
    referenceType: 'standalone',
    referenceId: null,
    note: note ?? null,
    date: now,
    createdAt: now,
  });

  await db
    .update(customers)
    .set({ balance: customer.balance + amount, updatedAt: now })
    .where(eq(customers.id, customerId));

  return getCustomerById(customerId);
}
