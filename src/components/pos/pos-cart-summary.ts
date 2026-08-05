import { formatMoney } from '@/lib/currency';

export function getPosCartSummary({
  itemCount,
  total,
  currencySymbol,
}: {
  itemCount: number;
  total: number;
  currencySymbol: string;
}) {
  return {
    itemLabel: `${itemCount} item${itemCount === 1 ? '' : 's'}`,
    totalLabel: formatMoney(total, currencySymbol),
  };
}
