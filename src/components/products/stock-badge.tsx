import * as React from 'react';
import { Badge } from '@/components/ui/badge';
import type { Product } from '@/db/schema';

export function StockBadge({ product }: { product: Product }) {
  if (product.stockQuantity <= 0) return <Badge variant="danger">Out of Stock</Badge>;
  if (product.stockQuantity <= (product.lowStockAlert ?? 5)) return <Badge variant="warning">Low</Badge>;
  return <Badge variant="success">In Stock</Badge>;
}
