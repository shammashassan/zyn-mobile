export interface CatalogItem {
  id: string;
  stockQuantity: number;
  lowStockAlert?: number | null;
}

export interface CatalogHealthSummary {
  totalProducts: number;
  inStockCount: number;
  lowStockCount: number;
  outOfStockCount: number;
}

export function calculateMarginPercent(costPrice: number, sellingPrice: number): number {
  if (!sellingPrice || sellingPrice <= 0) return 0;
  return Math.round(((sellingPrice - costPrice) / sellingPrice) * 100);
}

export function calculateCatalogHealth(products: CatalogItem[]): CatalogHealthSummary {
  let inStockCount = 0;
  let lowStockCount = 0;
  let outOfStockCount = 0;

  for (const p of products) {
    const threshold = p.lowStockAlert ?? 5;
    if (p.stockQuantity <= 0) {
      outOfStockCount++;
    } else if (p.stockQuantity <= threshold) {
      lowStockCount++;
    } else {
      inStockCount++;
    }
  }

  return {
    totalProducts: products.length,
    inStockCount,
    lowStockCount,
    outOfStockCount,
  };
}

export function formatStockStatusText(stockQuantity: number, lowStockAlert: number = 5): string {
  if (stockQuantity <= 0) {
    return 'Out of stock';
  }
  if (stockQuantity <= lowStockAlert) {
    return `Low stock (${stockQuantity} remaining)`;
  }
  return `${stockQuantity} in stock`;
}
