import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { MORE_SECTION_GROUPS } from '../src/components/more/more-hub-summary.ts';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('MORE_SECTION_GROUPS organizes modules into four domain groups', () => {
  assert.equal(MORE_SECTION_GROUPS.length, 4);
  assert.equal(MORE_SECTION_GROUPS[0].title, 'Operations');
  assert.equal(MORE_SECTION_GROUPS[1].title, 'Relationships');
  assert.equal(MORE_SECTION_GROUPS[2].title, 'Finance & Team');
  assert.equal(MORE_SECTION_GROUPS[3].title, 'System');
});

test('More index route uses sectioned grouping and accessible targets', () => {
  const source = read('../app/(tabs)/more/index.tsx');

  assert.match(source, /MORE_SECTION_GROUPS/);
  assert.match(source, /group\.title/);
  assert.match(source, /router\.push/);
});
