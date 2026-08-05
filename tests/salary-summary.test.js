import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculatePayrollHealth,
  formatSalaryTypeBadgeText,
  validateEmployeeForm,
} from '../src/components/salary/salary-summary.ts';

test('calculatePayrollHealth computes total active employees and estimated monthly payroll', () => {
  const employees = [
    { id: '1', name: 'Alice', salaryType: 'monthly', baseSalary: 25000, isActive: true },
    { id: '2', name: 'Bob', salaryType: 'weekly', baseSalary: 5000, isActive: true },
    { id: '3', name: 'Charlie', salaryType: 'monthly', baseSalary: 30000, isActive: false },
  ];

  const health = calculatePayrollHealth(employees);
  assert.equal(health.totalEmployees, 3);
  assert.equal(health.activeCount, 2);
  assert.equal(health.totalMonthlyPayroll, 45000); // 25000 + (5000 * 4)
});

test('formatSalaryTypeBadgeText formats salary types cleanly', () => {
  assert.equal(formatSalaryTypeBadgeText('monthly'), 'Monthly');
  assert.equal(formatSalaryTypeBadgeText('weekly'), 'Weekly');
  assert.equal(formatSalaryTypeBadgeText('daily'), 'Daily');
});

test('validateEmployeeForm validates employee name and base salary', () => {
  assert.deepEqual(validateEmployeeForm({ name: '', baseSalary: '1000' }), {
    valid: false,
    reason: 'Employee name is required',
  });
  assert.deepEqual(validateEmployeeForm({ name: 'John', baseSalary: '0' }), {
    valid: false,
    reason: 'Enter a valid base salary',
  });
  assert.deepEqual(validateEmployeeForm({ name: 'John', baseSalary: '15000' }), {
    valid: true,
  });
});
