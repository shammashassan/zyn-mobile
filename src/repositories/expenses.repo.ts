import { eq, desc, gte, lte, and, sql } from 'drizzle-orm';
import { db } from '@/db/client';
import { expenses, expenseCategories, type NewExpense } from '@/db/schema';
import { uuid } from '@/lib/uuid';

export async function getAllExpenseCategories() {
  return db.select().from(expenseCategories).orderBy(expenseCategories.name);
}

export interface ExpenseListParams {
  categoryId?: string;
  search?: string;
  fromDate?: number;
  toDate?: number;
}

export async function getAllExpenses(params: ExpenseListParams = {}) {
  const { categoryId, search, fromDate, toDate } = params;
  const conditions = [];
  if (categoryId) conditions.push(eq(expenses.categoryId, categoryId));
  if (search) conditions.push(sql`${expenses.description} LIKE ${`%${search}%`}`);
  if (fromDate) conditions.push(gte(expenses.date, fromDate));
  if (toDate) conditions.push(lte(expenses.date, toDate));

  return db
    .select()
    .from(expenses)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(expenses.date));
}

export async function getExpensesPaginated(params: ExpenseListParams & { limit?: number; offset?: number } = {}) {
  const { categoryId, search, fromDate, toDate, limit = 30, offset = 0 } = params;
  const conditions = [];
  if (categoryId) conditions.push(eq(expenses.categoryId, categoryId));
  if (search && search.trim()) {
    const q = `%${search.trim().toLowerCase()}%`;
    conditions.push(sql`lower(${expenses.description}) LIKE ${q}`);
  }
  if (fromDate) conditions.push(gte(expenses.date, fromDate));
  if (toDate) conditions.push(lte(expenses.date, toDate));

  const whereClause = conditions.length ? and(...conditions) : undefined;

  const items = await db
    .select()
    .from(expenses)
    .where(whereClause)
    .orderBy(desc(expenses.date))
    .limit(limit)
    .offset(offset);

  const countRow = await db
    .select({ count: sql<number>`count(*)` })
    .from(expenses)
    .where(whereClause)
    .get();

  const totalCount = countRow?.count ?? 0;

  return {
    items,
    totalCount,
    hasMore: offset + items.length < totalCount,
  };
}

export async function getExpenseById(id: string) {
  const result = db.select().from(expenses).where(eq(expenses.id, id)).get();
  return result ?? null;
}

export async function createExpense(data: Omit<NewExpense, 'id' | 'createdAt' | 'updatedAt'>) {
  const now = Date.now();
  return db
    .insert(expenses)
    .values({ id: uuid(), createdAt: now, updatedAt: now, ...data })
    .returning()
    .get();
}

export async function updateExpense(id: string, data: Partial<NewExpense>) {
  return db
    .update(expenses)
    .set({ ...data, updatedAt: Date.now() })
    .where(eq(expenses.id, id))
    .returning()
    .get();
}

export async function deleteExpense(id: string) {
  return db.delete(expenses).where(eq(expenses.id, id)).run();
}

export async function getExpenseSummaryByCategory(params: ExpenseListParams = {}) {
  const rows = await getAllExpenses(params);
  const categories = await getAllExpenseCategories();
  const byCategory = new Map<string, number>();
  for (const e of rows) {
    const key = e.categoryId ?? 'uncategorized';
    byCategory.set(key, (byCategory.get(key) ?? 0) + e.amount);
  }
  return categories
    .map((c) => ({ category: c, total: byCategory.get(c.id) ?? 0 }))
    .filter((c) => c.total > 0)
    .sort((a, b) => b.total - a.total);
}

export async function getExpensesTotal(params: ExpenseListParams = {}): Promise<number> {
  const conditions = [];
  if (params.categoryId) conditions.push(eq(expenses.categoryId, params.categoryId));
  if (params.fromDate) conditions.push(gte(expenses.date, params.fromDate));
  if (params.toDate) conditions.push(lte(expenses.date, params.toDate));

  const row = await db
    .select({ total: sql<number>`coalesce(sum(${expenses.amount}), 0)` })
    .from(expenses)
    .where(conditions.length ? and(...conditions) : undefined)
    .get();
  return row?.total ?? 0;
}
