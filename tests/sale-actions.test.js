import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

test('sale detail presents print and refund as explicit receipt actions', () => {
  const source = readFileSync(new URL('../app/(tabs)/sales/[id].tsx', import.meta.url), 'utf8');

  assert.match(source, /Receipt actions/);
  assert.match(source, /Print or share receipt/);
  assert.match(source, /Refund sale/);
  assert.match(source, /accessibilityLabel="Print or share receipt"/);
  assert.match(source, /accessibilityLabel="Refund sale"/);
});
