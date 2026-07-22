import { gte, desc, eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { sales, saleItems, expenses, products } from '@/db/schema';

function startOfDay(date = new Date()): number {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export interface DashboardKpis {
  todaySales: number;
  todaySalesCount: number;
  todayExpenses: number;
  todayExpensesCount: number;
  grossProfit: number;
  grossMarginPct: number;
  lowStockCount: number;
}

export async function getDashboardKpis(): Promise<DashboardKpis> {
  const since = startOfDay();

  const todaySales = await db.select().from(sales).where(gte(sales.createdAt, since));
  const todayExpensesRows = await db.select().from(expenses).where(gte(expenses.date, since));

  const todaySalesTotal = todaySales.reduce((sum, s) => sum + s.total, 0);
  const todayExpensesTotal = todayExpensesRows.reduce((sum, e) => sum + e.amount, 0);

  // Gross profit = revenue - cost of goods sold, computed from today's sale items.
  let cogs = 0;
  for (const sale of todaySales) {
    const items = await db.select().from(saleItems).where(eq(saleItems.saleId, sale.id));
    cogs += items.reduce((sum, i) => sum + i.costPrice * i.quantity, 0);
  }
  const grossProfit = todaySalesTotal - cogs;
  const grossMarginPct = todaySalesTotal > 0 ? (grossProfit / todaySalesTotal) * 100 : 0;

  const lowStockRows = await db.select().from(products);
  const lowStockCount = lowStockRows.filter(
    (p) => p.isActive && p.stockQuantity > 0 && p.stockQuantity <= (p.lowStockAlert ?? 5),
  ).length;

  return {
    todaySales: todaySalesTotal,
    todaySalesCount: todaySales.length,
    todayExpenses: todayExpensesTotal,
    todayExpensesCount: todayExpensesRows.length,
    grossProfit,
    grossMarginPct,
    lowStockCount,
  };
}

export interface DayTrendPoint {
  label: string;
  date: number;
  revenue: number;
  profit: number;
  expenses: number;
}

export async function getSevenDayTrend(): Promise<DayTrendPoint[]> {
  const points: DayTrendPoint[] = [];
  const today = new Date();

  for (let i = 6; i >= 0; i--) {
    const day = new Date(today);
    day.setDate(day.getDate() - i);
    const from = startOfDay(day);
    const to = from + 24 * 60 * 60 * 1000;

    const daySales = await db
      .select()
      .from(sales)
      .where(gte(sales.createdAt, from));
    const filteredSales = daySales.filter((s) => s.createdAt < to);

    const dayExpenses = await db.select().from(expenses).where(gte(expenses.date, from));
    const filteredExpenses = dayExpenses.filter((e) => e.date < to);

    const revenue = filteredSales.reduce((sum, s) => sum + s.total, 0);
    const expenseTotal = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);

    let cogs = 0;
    for (const sale of filteredSales) {
      const items = await db.select().from(saleItems).where(eq(saleItems.saleId, sale.id));
      cogs += items.reduce((sum, it) => sum + it.costPrice * it.quantity, 0);
    }

    points.push({
      label: day.toLocaleDateString('en-US', { weekday: 'short' }),
      date: from,
      revenue,
      profit: revenue - cogs,
      expenses: expenseTotal,
    });
  }

  return points;
}

export type ActivityItem =
  | { kind: 'sale'; id: string; label: string; amount: number; timestamp: number }
  | { kind: 'expense'; id: string; label: string; amount: number; timestamp: number };

export async function getRecentActivity(): Promise<ActivityItem[]> {
  const recentSales = await db.select().from(sales).orderBy(desc(sales.createdAt)).limit(5);
  const recentExpenses = await db.select().from(expenses).orderBy(desc(expenses.createdAt)).limit(3);

  const activity: ActivityItem[] = [
    ...recentSales.map((s) => ({
      kind: 'sale' as const,
      id: s.id,
      label: `${s.saleNumber} · ${s.customerName}`,
      amount: s.total,
      timestamp: s.createdAt,
    })),
    ...recentExpenses.map((e) => ({
      kind: 'expense' as const,
      id: e.id,
      label: e.description,
      amount: e.amount,
      timestamp: e.createdAt,
    })),
  ];

  return activity.sort((a, b) => b.timestamp - a.timestamp);
}
