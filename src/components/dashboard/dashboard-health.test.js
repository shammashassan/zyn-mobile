import assert from 'node:assert/strict';
import test from 'node:test';

import { getDashboardHealth } from './dashboard-health';

test('prioritizes low stock when the business needs replenishment', () => {
  const health = getDashboardHealth({
    grossMarginPct: 36,
    lowStockCount: 4,
    todayExpenses: 1800,
    todaySales: 12400,
  });

  assert.deepEqual(health, {
    action: 'review-stock',
    label: 'Restock attention',
    detail: '4 products need a stock check',
    tone: 'warning',
  });
});

test('celebrates a healthy profit day when stock is under control', () => {
  const health = getDashboardHealth({
    grossMarginPct: 42,
    lowStockCount: 0,
    todayExpenses: 1800,
    todaySales: 12400,
  });

  assert.deepEqual(health, {
    action: null,
    label: 'Healthy trading day',
    detail: '42% gross margin so far',
    tone: 'success',
  });
});
