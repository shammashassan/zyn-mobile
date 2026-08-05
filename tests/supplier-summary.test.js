import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateSupplierTotals,
  formatSupplierBalanceBadgeText,
  filterSuppliers,
} from '../src/components/suppliers/supplier-summary.ts';

test('calculateSupplierTotals computes payables owed and advance credit accurately', () => {
  const suppliers = [
    { id: '1', name: 'Global Logistics', balance: -5000 },
    { id: '2', name: 'Apex Supplies', balance: 1200 },
    { id: '3', name: 'Prime Wholesalers', balance: -3000 },
    { id: '4', name: 'Direct Factory', balance: 0 },
  ];

  const totals = calculateSupplierTotals(suppliers);
  assert.equal(totals.totalSuppliers, 4);
  assert.equal(totals.totalOwed, 8000);
  assert.equal(totals.totalCredit, 1200);
});

test('formatSupplierBalanceBadgeText formats payables status text cleanly', () => {
  assert.equal(formatSupplierBalanceBadgeText(-2500, '₹'), 'We owe ₹2,500.00');
  assert.equal(formatSupplierBalanceBadgeText(800, '₹'), '₹800.00 credit');
  assert.equal(formatSupplierBalanceBadgeText(0, '₹'), 'Settled balance');
});

test('filterSuppliers filters by name, contact person, or phone case-insensitively', () => {
  const suppliers = [
    { id: '1', name: 'Global Logistics', contactPerson: 'John Doe', phone: '9876543210' },
    { id: '2', name: 'Apex Supplies', contactPerson: 'Jane Smith', phone: '9123456789' },
  ];

  assert.equal(filterSuppliers(suppliers, 'global').length, 1);
  assert.equal(filterSuppliers(suppliers, 'jane').length, 1);
  assert.equal(filterSuppliers(suppliers, '9876').length, 1);
  assert.equal(filterSuppliers(suppliers, '').length, 2);
});
