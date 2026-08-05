import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculatePurchaseTotals,
  formatReceivingStatusBadgeText,
  validatePurchaseOrder,
} from '../src/components/purchases/purchase-summary.ts';

test('calculatePurchaseTotals computes purchase metrics and receiving status breakdown', () => {
  const purchases = [
    { id: '1', total: 5000, status: 'received' },
    { id: '2', total: 3000, status: 'partial' },
    { id: '3', total: 2000, status: 'pending' },
    { id: '4', total: 4000, status: 'received' },
  ];

  const totals = calculatePurchaseTotals(purchases);
  assert.equal(totals.totalPurchases, 4);
  assert.equal(totals.totalValue, 14000);
  assert.equal(totals.receivedCount, 2);
  assert.equal(totals.pendingCount, 2);
});

test('formatReceivingStatusBadgeText returns human-friendly receiving labels', () => {
  assert.equal(formatReceivingStatusBadgeText('received'), 'Received');
  assert.equal(formatReceivingStatusBadgeText('partial'), 'Partial');
  assert.equal(formatReceivingStatusBadgeText('pending'), 'Pending');
});

test('validatePurchaseOrder requires supplier selection and at least one item', () => {
  assert.deepEqual(validatePurchaseOrder({ supplierId: null, itemsCount: 0 }), {
    valid: false,
    reason: 'Select a supplier',
  });
  assert.deepEqual(validatePurchaseOrder({ supplierId: 'sup-1', itemsCount: 0 }), {
    valid: false,
    reason: 'Add at least one product',
  });
  assert.deepEqual(validatePurchaseOrder({ supplierId: 'sup-1', itemsCount: 2 }), {
    valid: true,
  });
});
