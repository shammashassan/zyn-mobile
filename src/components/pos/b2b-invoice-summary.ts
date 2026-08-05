import { formatMoney } from '../../lib/currency';
import { t } from '@/lib/i18n';

export type PaymentTerms = 'due_on_receipt' | 'net_15' | 'net_30';

export function calculateDueDate(terms: PaymentTerms, baseDate: Date = new Date()): Date {
  const result = new Date(baseDate);
  if (terms === 'net_15') {
    result.setDate(result.getDate() + 15);
  } else if (terms === 'net_30') {
    result.setDate(result.getDate() + 30);
  }
  return result;
}

export function formatCustomerBalanceStatus(balance: number, currencySymbol: string): string {
  if (balance < 0) {
    return t('sales.owes', { amount: formatMoney(Math.abs(balance), currencySymbol) });
  }
  if (balance > 0) {
    return t('sales.creditAvailable', { amount: formatMoney(balance, currencySymbol) });
  }
  return t('sales.noOutstandingBalance');
}

export function formatB2BCheckoutSummary(itemsCount: number, total: number, currencySymbol: string): string {
  const itemText = itemsCount === 1 ? t('sales.oneItem') : t('sales.countItems', { count: itemsCount });
  return `${itemText} · ${formatMoney(total, currencySymbol)}`;
}

export interface ValidationParams {
  customerId: string | null;
  itemsCount: number;
}

export function validateB2BInvoice({ customerId, itemsCount }: ValidationParams): { valid: boolean; reason: string | null } {
  if (!customerId) {
    return { valid: false, reason: t('sales.selectCustomerRequired') };
  }
  if (itemsCount === 0) {
    return { valid: false, reason: t('sales.addProductsRequired') };
  }
  return { valid: true, reason: null };
}
