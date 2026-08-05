import { formatMoney } from '@/lib/currency';

export interface CustomerItem {
  id: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  balance: number;
}

export interface CustomerTotals {
  totalCustomers: number;
  totalOwed: number;
  totalCredit: number;
}

export function calculateCustomerTotals(customers: CustomerItem[]): CustomerTotals {
  let totalOwed = 0;
  let totalCredit = 0;

  for (const c of customers) {
    if (c.balance < 0) {
      totalOwed += Math.abs(c.balance);
    } else if (c.balance > 0) {
      totalCredit += c.balance;
    }
  }

  return {
    totalCustomers: customers.length,
    totalOwed,
    totalCredit,
  };
}

export function formatCustomerBalanceBadgeText(
  balance: number,
  currencySymbol: string,
  t?: (key: any, params?: any) => string
): string {
  if (balance < 0) {
    return t
      ? t('customers.owesAmount', { amount: formatMoney(Math.abs(balance), currencySymbol) })
      : `Owes ${formatMoney(Math.abs(balance), currencySymbol)}`;
  }
  if (balance > 0) {
    return t
      ? t('customers.creditAmount', { amount: formatMoney(balance, currencySymbol) })
      : `${formatMoney(balance, currencySymbol)} credit`;
  }
  return t ? t('customers.clearBalance') : 'Clear balance';
}

export function filterCustomers<T extends { name: string; phone?: string | null; email?: string | null }>(
  customers: T[],
  query: string
): T[] {
  if (!query.trim()) return customers;
  const q = query.toLowerCase().trim();
  return customers.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      (c.phone && c.phone.toLowerCase().includes(q)) ||
      (c.email && c.email.toLowerCase().includes(q))
  );
}
