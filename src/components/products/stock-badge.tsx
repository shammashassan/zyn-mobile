import * as React from 'react';
import { Badge } from '@/components/ui/badge';
import { Text } from '@/components/ui/text';
import { useTranslation } from '@/lib/i18n';
import type { Product } from '@/db/schema';

export function StockBadge({ product }: { product: Product }) {
  const { t } = useTranslation();
  if (product.stockQuantity <= 0) return <Badge variant="danger"><Text>{t('products.outOfStock')}</Text></Badge>;
  if (product.stockQuantity <= (product.lowStockAlert ?? 5)) return <Badge variant="warning"><Text>{t('products.lowStock')}</Text></Badge>;
  return <Badge variant="success"><Text>{t('products.inStock')}</Text></Badge>;
}
