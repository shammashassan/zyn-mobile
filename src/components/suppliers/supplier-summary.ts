import { formatMoney } from '../../lib/currency';

export interface SupplierItem {
  id: string;
  name: string;
  contactPerson?: string | null;
  phone?: string | null;
  email?: string | null;
  balance: number;
}

export interface SupplierTotals {
  totalSuppliers: number;
  totalOwed: number;
  totalCredit: number;
}

export function calculateSupplierTotals(suppliers: SupplierItem[]): SupplierTotals {
  let totalOwed = 0;
  let totalCredit = 0;

  for (const s of suppliers) {
    if (s.balance < 0) {
      totalOwed += Math.abs(s.balance);
    } else if (s.balance > 0) {
      totalCredit += s.balance;
    }
  }

  return {
    totalSuppliers: suppliers.length,
    totalOwed,
    totalCredit,
  };
}

export function formatSupplierBalanceBadgeText(balance: number, currencySymbol: string, t?: (key: any, params?: any) => string): string {
  if (t) {
    if (balance < 0) {
      return t('suppliers.weOweAmount', { amount: formatMoney(Math.abs(balance), currencySymbol) });
    }
    if (balance > 0) {
      return t('suppliers.supplierCreditAmount', { amount: formatMoney(balance, currencySymbol) });
    }
    return t('suppliers.settledBalance');
  }
  if (balance < 0) {
    return `We owe ${formatMoney(Math.abs(balance), currencySymbol)}`;
  }
  if (balance > 0) {
    return `${formatMoney(balance, currencySymbol)} credit`;
  }
  return 'Settled balance';
}

export function filterSuppliers<
  T extends { name: string; contactPerson?: string | null; phone?: string | null; email?: string | null }
>(suppliers: T[], query: string): T[] {
  if (!query.trim()) return suppliers;
  const q = query.toLowerCase().trim();
  return suppliers.filter(
    (s) =>
      s.name.toLowerCase().includes(q) ||
      (s.contactPerson && s.contactPerson.toLowerCase().includes(q)) ||
      (s.phone && s.phone.toLowerCase().includes(q)) ||
      (s.email && s.email.toLowerCase().includes(q))
  );
}
