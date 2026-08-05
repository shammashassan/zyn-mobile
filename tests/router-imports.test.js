import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

test('uses Expo Router’s React Navigation entry point in the root layout', () => {
  const source = readFileSync(new URL('../app/_layout.tsx', import.meta.url), 'utf8');

  assert.doesNotMatch(source, /from ['"]@react-navigation\/native['"]/);
  assert.match(source, /from ['"]expo-router\/react-navigation['"]/);
});
