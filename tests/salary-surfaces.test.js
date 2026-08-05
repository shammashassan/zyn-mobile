import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('salary index surfaces operational payroll health and search bar', () => {
  const source = read('../app/(tabs)/more/salary/index.tsx');

  assert.match(source, /Salary & Team/);
  assert.match(source, /Estimated Monthly Payroll/);
  assert.match(source, /calculatePayrollHealth/);
  assert.match(source, /Search by name, role, or phone/);
});

test('new employee form uses structured compensation cards and validation', () => {
  const source = read('../app/(tabs)/more/salary/new.tsx');

  assert.match(source, /Add Employee/);
  assert.match(source, /validateEmployeeForm/);
  assert.match(source, /Salary Frequency/);
});

test('pay salary screen presents adjustments and payment method selection', () => {
  const source = read('../app/(tabs)/more/salary/[id]/pay.tsx');

  assert.match(source, /Pay Salary/);
  assert.match(source, /Adjustments & Allowances/);
  assert.match(source, /Total Net Payable/);
  assert.match(source, /Payment Method/);
});
