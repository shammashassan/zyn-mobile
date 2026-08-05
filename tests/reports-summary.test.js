import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateNetProfit,
  formatProfitStatusText,
  calculateGrossMarginPercent,
} from '../src/components/reports/report-summary.ts';

test('calculateNetProfit correctly subtracts COGS and expenses from revenue', () => {
  assert.equal(calculateNetProfit(10000, 4000, 2000), 4000);
  assert.equal(calculateNetProfit(5000, 3000, 3000), -1000);
});

test('formatProfitStatusText identifies positive vs negative profit status', () => {
  assert.equal(formatProfitStatusText(4000), 'Net Profit');
  assert.equal(formatProfitStatusText(-1000), 'Net Loss');
  assert.equal(formatProfitStatusText(0), 'Break Even');
});

test('calculateGrossMarginPercent computes gross margin percentage accurately', () => {
  assert.equal(calculateGrossMarginPercent(10000, 4000), 60);
  assert.equal(calculateGrossMarginPercent(0, 0), 0);
});
