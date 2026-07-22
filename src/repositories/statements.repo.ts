import { eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { sales, purchases, payments } from '@/db/schema';
import { getCustomerById } from './customers.repo';
import { getSupplierById } from './suppliers.repo';

export interface LedgerRow {
  date: number;
  ref: string;
  debit: number;
  credit: number;
  balance: number;
}

export interface Statement {
  partyName: string;
  periodFrom: number;
  periodTo: number;
  openingBalance: number;
  rows: LedgerRow[];
  closingBalance: number;
}

/**
 * Builds a running-balance ledger for one customer, per PRD §9.7's statement
 * table format. Debit = an invoice raised (increases what they owe);
 * Credit = a payment received (decreases what they owe). Every B2B sale
 * always produces a matching payments-ledger row (see sales.repo.ts) whether
 * it was settled immediately or later, so this always nets correctly.
 */
export async function getCustomerStatement(
  customerId: string,
  periodFrom: number,
  periodTo: number,
): Promise<Statement> {
  const customer = await getCustomerById(customerId);
  const allSales = await db.select().from(sales).where(eq(sales.customerId, customerId));
  const allPayments = await db.select().from(payments).where(eq(payments.partyId, customerId));

  const debitEntries = allSales.map((s) => ({ date: s.createdAt, ref: s.saleNumber, debit: s.total, credit: 0 }));
  const creditEntries = allPayments
    .filter((p) => p.partyType === 'customer')
    .map((p) => ({ date: p.date, ref: 'Payment', debit: 0, credit: p.amount }));

  return buildStatement(customer?.name ?? 'Customer', [...debitEntries, ...creditEntries], periodFrom, periodTo);
}

/**
 * Builds a running-balance ledger for one supplier. Debit = a purchase
 * received (increases what we owe them); Credit = a payment we made
 * (decreases what we owe).
 */
export async function getSupplierStatement(
  supplierId: string,
  periodFrom: number,
  periodTo: number,
): Promise<Statement> {
  const supplier = await getSupplierById(supplierId);
  const allPurchases = await db.select().from(purchases).where(eq(purchases.supplierId, supplierId));
  const allPayments = await db.select().from(payments).where(eq(payments.partyId, supplierId));

  const debitEntries = allPurchases.map((p) => ({
    date: p.createdAt,
    ref: p.purchaseNumber,
    debit: p.total,
    credit: 0,
  }));
  const creditEntries = allPayments
    .filter((p) => p.partyType === 'supplier')
    .map((p) => ({ date: p.date, ref: 'Payment', debit: 0, credit: p.amount }));

  return buildStatement(supplier?.name ?? 'Supplier', [...debitEntries, ...creditEntries], periodFrom, periodTo);
}

function buildStatement(
  partyName: string,
  entries: { date: number; ref: string; debit: number; credit: number }[],
  periodFrom: number,
  periodTo: number,
): Statement {
  const sorted = entries.slice().sort((a, b) => a.date - b.date);

  const openingBalance = sorted
    .filter((e) => e.date < periodFrom)
    .reduce((bal, e) => bal + e.debit - e.credit, 0);

  const periodEntries = sorted.filter((e) => e.date >= periodFrom && e.date <= periodTo);

  let running = openingBalance;
  const rows: LedgerRow[] = periodEntries.map((e) => {
    running += e.debit - e.credit;
    return { date: e.date, ref: e.ref, debit: e.debit, credit: e.credit, balance: running };
  });

  return { partyName, periodFrom, periodTo, openingBalance, rows, closingBalance: running };
}
