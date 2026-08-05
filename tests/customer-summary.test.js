import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCustomerTotals,
  formatCustomerBalanceBadgeText,
  filterCustomers,
} from '../src/components/customers/customer-summary.ts';

test('calculateCustomerTotals computes balance and credit totals accurately', () => {
  const customers = [
    { id: '1', name: 'Acme Corp', balance: -1500 },
    { id: '2', name: 'Beta Ltd', balance: 500 },
    { id: '3', name: 'Gamma Co', balance: -500 },
    { id: '4', name: 'Delta', balance: 0 },
  ];

  const totals = calculateCustomerTotals(customers);
  assert.equal(totals.totalCustomers, 4);
  assert.equal(totals.totalOwed, 2000);
  assert.equal(totals.totalCredit, 500);
});

test('formatCustomerBalanceBadgeText formats status text cleanly', () => {
  assert.equal(formatCustomerBalanceBadgeText(-1200, '₹'), 'Owes ₹1,200.00');
  assert.equal(formatCustomerBalanceBadgeText(300, '₹'), '₹300.00 credit');
  assert.equal(formatCustomerBalanceBadgeText(0, '₹'), 'Clear balance');
});

test('filterCustomers filters by name or phone case-insensitively', () => {
  const customers = [
    { id: '1', name: 'Alice Smith', phone: '9876543210' },
    { id: '2', name: 'Bob Jones', phone: '9123456789' },
  ];

  assert.equal(filterCustomers(customers, 'alice').length, 1);
  assert.equal(filterCustomers(customers, '9123').length, 1);
  assert.equal(filterCustomers(customers, '').length, 2);
});
