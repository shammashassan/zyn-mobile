import { gte, lte, and, eq, inArray } from 'drizzle-orm';
import { db } from '@/db/client';
import { sales, saleItems, expenses, expenseCategories, products, salaryPayments, employees, suppliers } from '@/db/schema';

export interface SalesSummaryReport {
  periodFrom: number;
  periodTo: number;
  saleCount: number;
  revenue: number;
  discounts: number;
  tax: number;
  byPaymentMethod: { method: string; total: number; count: number }[];
  byType: { type: string; total: number; count: number }[];
}

export async function getSalesSummaryReport(periodFrom: number, periodTo: number): Promise<SalesSummaryReport> {
  const rows = await db
    .select()
    .from(sales)
    .where(and(gte(sales.createdAt, periodFrom), lte(sales.createdAt, periodTo)));

  const byPaymentMethod = new Map<string, { total: number; count: number }>();
  const byType = new Map<string, { total: number; count: number }>();
  let revenue = 0;
  let discounts = 0;
  let tax = 0;

  for (const s of rows) {
    revenue += s.total;
    discounts += s.discountAmount;
    tax += s.taxAmount;

    const pm = byPaymentMethod.get(s.paymentMethod) ?? { total: 0, count: 0 };
    pm.total += s.total;
    pm.count += 1;
    byPaymentMethod.set(s.paymentMethod, pm);

    const t = byType.get(s.type) ?? { total: 0, count: 0 };
    t.total += s.total;
    t.count += 1;
    byType.set(s.type, t);
  }

  return {
    periodFrom,
    periodTo,
    saleCount: rows.length,
    revenue,
    discounts,
    tax,
    byPaymentMethod: Array.from(byPaymentMethod, ([method, v]) => ({ method, ...v })),
    byType: Array.from(byType, ([type, v]) => ({ type, ...v })),
  };
}

export interface ProfitLossReport {
  periodFrom: number;
  periodTo: number;
  revenue: number;
  cogs: number;
  grossProfit: number;
  totalExpenses: number;
  netProfit: number;
}

export async function getProfitLossReport(periodFrom: number, periodTo: number): Promise<ProfitLossReport> {
  const saleRows = await db
    .select()
    .from(sales)
    .where(and(gte(sales.createdAt, periodFrom), lte(sales.createdAt, periodTo)));

  let revenue = 0;
  let cogs = 0;
  if (saleRows.length > 0) {
    const saleIds = saleRows.map((s) => s.id);
    const items = await db
      .select({ costPrice: saleItems.costPrice, quantity: saleItems.quantity })
      .from(saleItems)
      .where(inArray(saleItems.saleId, saleIds));

    for (const s of saleRows) {
      revenue += s.total;
    }
    for (const i of items) {
      cogs += i.costPrice * i.quantity;
    }
  }

  const expenseRows = await db
    .select()
    .from(expenses)
    .where(and(gte(expenses.date, periodFrom), lte(expenses.date, periodTo)));
  const totalExpenses = expenseRows.reduce((sum, e) => sum + e.amount, 0);

  const grossProfit = revenue - cogs;
  const netProfit = grossProfit - totalExpenses;

  return { periodFrom, periodTo, revenue, cogs, grossProfit, totalExpenses, netProfit };
}

export interface InventoryReport {
  totalProducts: number;
  totalStockValueAtCost: number;
  totalStockValueAtSelling: number;
  lowStockCount: number;
  lowStockItems: { name: string; stockQuantity: number; unit: string; lowStockAlert: number }[];
}

export async function getInventoryReport(): Promise<InventoryReport> {
  const rows = await db.select().from(products).where(eq(products.isActive, true));

  let totalStockValueAtCost = 0;
  let totalStockValueAtSelling = 0;
  const lowStockItems: InventoryReport['lowStockItems'] = [];

  for (const p of rows) {
    totalStockValueAtCost += p.costPrice * p.stockQuantity;
    totalStockValueAtSelling += p.sellingPrice * p.stockQuantity;
    if (p.stockQuantity > 0 && p.stockQuantity <= (p.lowStockAlert ?? 5)) {
      lowStockItems.push({
        name: p.name,
        stockQuantity: p.stockQuantity,
        unit: p.unit,
        lowStockAlert: p.lowStockAlert ?? 5,
      });
    }
  }

  return {
    totalProducts: rows.length,
    totalStockValueAtCost,
    totalStockValueAtSelling,
    lowStockCount: lowStockItems.length,
    lowStockItems,
  };
}

export interface ExpenseReport {
  periodFrom: number;
  periodTo: number;
  total: number;
  byCategory: { name: string; total: number }[];
  bySupplier: { name: string; total: number }[];
}

export async function getExpenseReport(periodFrom: number, periodTo: number): Promise<ExpenseReport> {
  const rows = await db
    .select()
    .from(expenses)
    .where(and(gte(expenses.date, periodFrom), lte(expenses.date, periodTo)));
  const categories = await db.select().from(expenseCategories);
  const allSuppliers = await db.select().from(suppliers);

  const byCategory = new Map<string, number>();
  const bySupplier = new Map<string, number>();
  let total = 0;

  for (const e of rows) {
    total += e.amount;
    const catName = categories.find((c) => c.id === e.categoryId)?.name ?? 'Uncategorized';
    byCategory.set(catName, (byCategory.get(catName) ?? 0) + e.amount);
    if (e.supplierId) {
      const supName = allSuppliers.find((s) => s.id === e.supplierId)?.name ?? 'Unknown Supplier';
      bySupplier.set(supName, (bySupplier.get(supName) ?? 0) + e.amount);
    }
  }

  return {
    periodFrom,
    periodTo,
    total,
    byCategory: Array.from(byCategory, ([name, total]) => ({ name, total })).sort((a, b) => b.total - a.total),
    bySupplier: Array.from(bySupplier, ([name, total]) => ({ name, total })).sort((a, b) => b.total - a.total),
  };
}

export interface PayrollReport {
  periodFrom: number;
  periodTo: number;
  totalPaid: number;
  byEmployee: { name: string; total: number; paymentCount: number }[];
}

export async function getPayrollReport(periodFrom: number, periodTo: number): Promise<PayrollReport> {
  const rows = await db
    .select()
    .from(salaryPayments)
    .where(and(gte(salaryPayments.paymentDate, periodFrom), lte(salaryPayments.paymentDate, periodTo)));
  const allEmployees = await db.select().from(employees);

  const byEmployee = new Map<string, { total: number; count: number }>();
  let totalPaid = 0;

  for (const p of rows) {
    totalPaid += p.netSalary;
    const name = allEmployees.find((e) => e.id === p.employeeId)?.name ?? 'Unknown';
    const existing = byEmployee.get(name) ?? { total: 0, count: 0 };
    existing.total += p.netSalary;
    existing.count += 1;
    byEmployee.set(name, existing);
  }

  return {
    periodFrom,
    periodTo,
    totalPaid,
    byEmployee: Array.from(byEmployee, ([name, v]) => ({ name, total: v.total, paymentCount: v.count })),
  };
}
