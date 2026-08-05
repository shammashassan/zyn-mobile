import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateExpenseTotals,
  groupExpensesByCategory,
  validateExpenseForm,
} from '../src/components/expenses/expense-summary.ts';

test('calculateExpenseTotals computes total spend and average expense accurately', () => {
  const expenses = [
    { id: '1', amount: 150, categoryId: 'cat-1' },
    { id: '2', amount: 350, categoryId: 'cat-2' },
    { id: '3', amount: 100, categoryId: 'cat-1' },
  ];

  const totals = calculateExpenseTotals(expenses);
  assert.equal(totals.totalExpenses, 3);
  assert.equal(totals.totalAmount, 600);
  assert.equal(totals.averageAmount, 200);
});

test('groupExpensesByCategory aggregates spending by category ID', () => {
  const expenses = [
    { id: '1', amount: 200, categoryId: 'cat-1' },
    { id: '2', amount: 300, categoryId: 'cat-2' },
    { id: '3', amount: 100, categoryId: 'cat-1' },
  ];

  const grouped = groupExpensesByCategory(expenses);
  assert.equal(grouped['cat-1'], 300);
  assert.equal(grouped['cat-2'], 300);
});

test('validateExpenseForm validates amount, category, and description', () => {
  assert.deepEqual(validateExpenseForm({ amount: '0', categoryId: 'c1', description: 'Rent' }), {
    valid: false,
    reason: 'Enter a valid amount',
  });
  assert.deepEqual(validateExpenseForm({ amount: '500', categoryId: null, description: 'Rent' }), {
    valid: false,
    reason: 'Select a category',
  });
  assert.deepEqual(validateExpenseForm({ amount: '500', categoryId: 'c1', description: '  ' }), {
    valid: false,
    reason: 'Add a short description',
  });
  assert.deepEqual(validateExpenseForm({ amount: '500', categoryId: 'c1', description: 'Office Supplies' }), {
    valid: true,
  });
});
