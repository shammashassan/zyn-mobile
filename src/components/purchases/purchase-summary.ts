export interface PurchaseItem {
  id: string;
  total: number;
  status: 'received' | 'partial' | 'pending' | string;
}

export interface PurchaseTotals {
  totalPurchases: number;
  totalValue: number;
  receivedCount: number;
  pendingCount: number;
}

export function calculatePurchaseTotals(purchases: PurchaseItem[]): PurchaseTotals {
  const active = purchases.filter((p) => p.status !== 'voided');
  let totalValue = 0;
  let receivedCount = 0;
  let pendingCount = 0;

  for (const p of active) {
    totalValue += p.total;
    if (p.status === 'received') {
      receivedCount++;
    } else {
      pendingCount++;
    }
  }

  return {
    totalPurchases: active.length,
    totalValue,
    receivedCount,
    pendingCount,
  };
}

export function formatReceivingStatusBadgeText(status: string, t?: (key: any) => string): string {
  if (t) {
    if (status === 'received') return t('purchases.received');
    if (status === 'partial') return t('purchases.partial');
    if (status === 'pending') return t('purchases.pending');
    if (status === 'voided') return t('purchases.voided');
  }
  if (status === 'received') return 'Received';
  if (status === 'partial') return 'Partial';
  if (status === 'pending') return 'Pending';
  if (status === 'voided') return 'Voided';
  return status.charAt(0).toUpperCase() + status.slice(1);
}

export function validatePurchaseOrder({
  supplierId,
  itemsCount,
}: {
  supplierId: string | null;
  itemsCount: number;
}): { valid: boolean; reason?: string } {
  if (!supplierId) {
    return { valid: false, reason: 'Select a supplier' };
  }
  if (itemsCount === 0) {
    return { valid: false, reason: 'Add at least one product' };
  }
  return { valid: true };
}
