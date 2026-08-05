import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

test('uses an explicit clipped style for the revenue hero gradient', () => {
  const source = readFileSync(new URL('../app/(tabs)/index.tsx', import.meta.url), 'utf8');

  assert.match(source, /<LinearGradient[\s\S]*style=\{styles\.revenueHero\}/);
  assert.match(source, /revenueHero:\s*\{[\s\S]*borderRadius:\s*28/);
  assert.match(source, /revenueHero:\s*\{[\s\S]*overflow:\s*'hidden'/);
  assert.match(source, /revenueHero:\s*\{[\s\S]*marginBottom:\s*20/);
});
