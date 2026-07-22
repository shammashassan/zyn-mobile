import * as React from 'react';
import { Badge } from '@/components/ui/badge';
import { formatMoney } from '@/lib/currency';

/**
 * Customer balance sign convention (PRD §7): positive = we owe them,
 * negative = they owe us. Supplier balance: positive = we owe them.
 */
export function CustomerBalanceBadge({ balance, symbol }: { balance: number; symbol: string }) {
  if (balance === 0) return <Badge variant="default">Settled</Badge>;
  if (balance < 0) return <Badge variant="danger">Owes {formatMoney(Math.abs(balance), symbol)}</Badge>;
  return <Badge variant="success">Credit {formatMoney(balance, symbol)}</Badge>;
}

export function SupplierBalanceBadge({ balance, symbol }: { balance: number; symbol: string }) {
  if (balance === 0) return <Badge variant="default">Settled</Badge>;
  return <Badge variant="warning">We owe {formatMoney(balance, symbol)}</Badge>;
}
