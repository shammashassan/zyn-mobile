import * as React from 'react';
import { Badge } from '@/components/ui/badge';
import { Text } from '@/components/ui/text';
import { formatMoney } from '@/lib/currency';
import { useTranslation } from '@/lib/i18n';

/**
 * Customer balance sign convention (PRD §7): positive = we owe them,
 * negative = they owe us. Supplier balance: positive = we owe them.
 */
export function CustomerBalanceBadge({ balance, symbol }: { balance: number; symbol: string }) {
  const { t } = useTranslation();
  if (balance === 0) return <Badge variant="default" className="self-start"><Text className="text-center flex-shrink" numberOfLines={2}>{t('common.settled')}</Text></Badge>;
  if (balance < 0) return <Badge variant="danger" className="self-start"><Text className="text-center flex-shrink" numberOfLines={2}>{t('customers.owes')} {formatMoney(Math.abs(balance), symbol)}</Text></Badge>;
  return <Badge variant="success" className="self-start"><Text className="text-center flex-shrink" numberOfLines={2}>{t('customers.credit')} {formatMoney(balance, symbol)}</Text></Badge>;
}

export function SupplierBalanceBadge({ balance, symbol }: { balance: number; symbol: string }) {
  const { t } = useTranslation();
  if (balance === 0) return <Badge variant="default" className="self-start"><Text className="text-center flex-shrink" numberOfLines={2}>{t('common.settled')}</Text></Badge>;
  return <Badge variant="warning" className="self-start"><Text className="text-center flex-shrink" numberOfLines={2}>{t('suppliers.weOwe')} {formatMoney(balance, symbol)}</Text></Badge>;
}
