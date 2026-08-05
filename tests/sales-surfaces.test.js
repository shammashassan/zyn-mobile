import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('B2B customer search exposes a compact create-customer action', () => {
  const source = read('../app/(tabs)/sales/new-b2b.tsx');

  assert.match(source, /UserPlus/);
  assert.match(source, /accessibilityLabel="Create new customer"/);
});

test('sales hub presents the operational routes as a workbench', () => {
  const source = read('../app/(tabs)/sales/index.tsx');

  assert.match(source, /Quick sale/);
  assert.match(source, /Invoice/);
  assert.match(source, /Sales activity/);
});

test('sales history has an activity-oriented header and filter affordance', () => {
  const source = read('../app/(tabs)/sales/history.tsx');

  assert.match(source, /Sales activity/);
  assert.match(source, /Filter/);
});
