import * as React from 'react';
import { Badge } from '@/components/ui/badge';
import { Text } from '@/components/ui/text';
import { formatMoney } from '@/lib/currency';

/**
 * Customer balance sign convention (PRD §7): positive = we owe them,
 * negative = they owe us. Supplier balance: positive = we owe them.
 */
export function CustomerBalanceBadge({ balance, symbol }: { balance: number; symbol: string }) {
  if (balance === 0) return <Badge variant="default"><Text>Settled</Text></Badge>;
  if (balance < 0) return <Badge variant="danger"><Text>Owes {formatMoney(Math.abs(balance), symbol)}</Text></Badge>;
  return <Badge variant="success"><Text>Credit {formatMoney(balance, symbol)}</Text></Badge>;
}

export function SupplierBalanceBadge({ balance, symbol }: { balance: number; symbol: string }) {
  if (balance === 0) return <Badge variant="default"><Text>Settled</Text></Badge>;
  return <Badge variant="warning"><Text>We owe {formatMoney(balance, symbol)}</Text></Badge>;
}
