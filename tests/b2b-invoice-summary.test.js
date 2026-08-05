import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDueDate,
  formatCustomerBalanceStatus,
  formatB2BCheckoutSummary,
  validateB2BInvoice,
} from '../src/components/pos/b2b-invoice-summary.ts';

test('calculateDueDate generates correct date based on payment terms', () => {
  const base = new Date('2026-07-24T00:00:00Z');
  
  assert.equal(
    calculateDueDate('due_on_receipt', base).toISOString().slice(0, 10),
    '2026-07-24'
  );
  assert.equal(
    calculateDueDate('net_15', base).toISOString().slice(0, 10),
    '2026-08-08'
  );
  assert.equal(
    calculateDueDate('net_30', base).toISOString().slice(0, 10),
    '2026-08-23'
  );
});

test('formatCustomerBalanceStatus formats credit and debt status cleanly', () => {
  assert.equal(
    formatCustomerBalanceStatus(-1500, '₹'),
    'Owes ₹1,500.00'
  );
  assert.equal(
    formatCustomerBalanceStatus(500, '₹'),
    '₹500.00 credit available'
  );
  assert.equal(
    formatCustomerBalanceStatus(0, '₹'),
    'No outstanding balance'
  );
});

test('formatB2BCheckoutSummary creates accessible cart summary text', () => {
  assert.equal(
    formatB2BCheckoutSummary(0, 0, '₹'),
    '0 items · ₹0.00'
  );
  assert.equal(
    formatB2BCheckoutSummary(3, 4500, '₹'),
    '3 items · ₹4,500.00'
  );
});

test('validateB2BInvoice requires a valid customer and at least one item', () => {
  assert.deepEqual(
    validateB2BInvoice({ customerId: null, itemsCount: 2 }),
    { valid: false, reason: 'Select a customer for B2B invoice' }
  );
  assert.deepEqual(
    validateB2BInvoice({ customerId: 'cust-1', itemsCount: 0 }),
    { valid: false, reason: 'Add at least one product to the invoice' }
  );
  assert.deepEqual(
    validateB2BInvoice({ customerId: 'cust-1', itemsCount: 2 }),
    { valid: true, reason: null }
  );
});
