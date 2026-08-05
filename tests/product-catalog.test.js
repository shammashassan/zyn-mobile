import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateMarginPercent,
  calculateCatalogHealth,
  formatStockStatusText,
} from '../src/components/products/product-health.ts';

test('calculateMarginPercent handles profit and zero/negative selling prices', () => {
  assert.equal(calculateMarginPercent(100, 150), 33);
  assert.equal(calculateMarginPercent(50, 100), 50);
  assert.equal(calculateMarginPercent(100, 0), 0);
  assert.equal(calculateMarginPercent(120, 100), -20);
});

test('calculateCatalogHealth computes stock breakdown metrics accurately', () => {
  const products = [
    { id: '1', stockQuantity: 20, lowStockAlert: 5 },
    { id: '2', stockQuantity: 3, lowStockAlert: 5 },
    { id: '3', stockQuantity: 0, lowStockAlert: 5 },
    { id: '4', stockQuantity: 15, lowStockAlert: 10 },
  ];

  const health = calculateCatalogHealth(products);
  assert.equal(health.totalProducts, 4);
  assert.equal(health.inStockCount, 2);
  assert.equal(health.lowStockCount, 1);
  assert.equal(health.outOfStockCount, 1);
});

test('formatStockStatusText returns scannable status labels', () => {
  assert.equal(formatStockStatusText(0, 5), 'Out of stock');
  assert.equal(formatStockStatusText(3, 5), 'Low stock (3 remaining)');
  assert.equal(formatStockStatusText(25, 5), '25 in stock');
});
