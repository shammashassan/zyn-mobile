import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

test('sale detail exposes a summary-first operational layout', () => {
  const source = readFileSync(new URL('../app/(tabs)/sales/[id].tsx', import.meta.url), 'utf8');

  assert.match(source, /Sale summary/);
  assert.match(source, /Line items/);
  assert.match(source, /Payment timeline/);
});
