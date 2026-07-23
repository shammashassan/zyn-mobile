import * as React from 'react';
import { Badge } from '@/components/ui/badge';
import { Text } from '@/components/ui/text';
import type { Product } from '@/db/schema';

export function StockBadge({ product }: { product: Product }) {
  if (product.stockQuantity <= 0) return <Badge variant="danger"><Text>Out of Stock</Text></Badge>;
  if (product.stockQuantity <= (product.lowStockAlert ?? 5)) return <Badge variant="warning"><Text>Low</Text></Badge>;
  return <Badge variant="success"><Text>In Stock</Text></Badge>;
}
