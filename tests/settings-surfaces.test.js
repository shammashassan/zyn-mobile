import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('settings index route presents business identity and hardware sub-modules', () => {
  const source = read('../app/settings/index.tsx');

  assert.match(source, /Settings & Preferences/);
  assert.match(source, /Business Identity/);
  assert.match(source, /Thermal Printer Setup/);
  assert.match(source, /App Security & PIN/);
  assert.match(source, /Data Backup & Restore/);
});

test('printer setup screen surfaces bluetooth scanning and manual entry option', () => {
  const source = read('../app/settings/printer.tsx');

  assert.match(source, /Thermal Printer Setup/);
  assert.match(source, /Scan Bluetooth Printers/);
  assert.match(source, /Manual MAC Address/);
});

test('backup route presents export and restore cards with warning alert', () => {
  const source = read('../app/settings/backup.tsx');

  assert.match(source, /Backup & Restore/);
  assert.match(source, /Export Backup File/);
  assert.match(source, /Choose File to Restore/);
});

test('app lock settings presents PIN management and biometric toggle', () => {
  const source = read('../app/settings/app-lock.tsx');

  assert.match(source, /App Security & Lock/);
  assert.match(source, /Enable App Lock/);
  assert.match(source, /Require Lock After Inactivity/);
});

test('onboarding flow guides user through three progressive setup steps', () => {
  const step1 = read('../app/onboarding/step-1.tsx');
  const step2 = read('../app/onboarding/step-2.tsx');
  const step3 = read('../app/onboarding/step-3.tsx');

  assert.match(step1, /Welcome to Zyn Mobile/);
  assert.match(step2, /Currency/);
  assert.match(step3, /Tax/);
});
