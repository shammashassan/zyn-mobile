#!/usr/bin/env node
/**
 * Zyn Mobile — Device-Bound License Key Generator
 * ==================================================
 * Run this on YOUR machine (not shipped to customers).
 *
 * Usage:
 *   node scripts/generate-key.js <DEVICE_ID>
 *   npm run generate:key <DEVICE_ID>
 *
 * Example:
 *   node scripts/generate-key.js 8A2F9B4D
 *   Output: ZYN-8A2F9B4D-C7E1F2
 *
 * How it works:
 * The key is tied directly to the customer's 8-character Device ID.
 * If Customer A shares the key with Customer B, it WILL NOT WORK on Customer B's device.
 */

const crypto = require('crypto');

const fs = require('fs');
const path = require('path');

// eslint-disable-next-line no-undef
const envPath = path.resolve(__dirname, '../.env');
if (fs.existsSync(envPath)) {
  const envFile = fs.readFileSync(envPath, 'utf8');
  envFile.split('\n').forEach(line => {
    const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
    if (match) {
      process.env[match[1]] = match[2].trim();
    }
  });
}

const TRIAL_SECRET = process.env.EXPO_PUBLIC_TRIAL_SECRET;
if (!TRIAL_SECRET) {
  console.error('❌  Missing EXPO_PUBLIC_TRIAL_SECRET in .env file.');
  process.exit(1);
}

function sha256(input) {
  return crypto.createHash('sha256').update(input).digest('hex');
}

function shortHash(input, length = 6) {
  return sha256(input).slice(0, length).toUpperCase();
}

function generateLicenseKey(deviceId) {
  const cleanId = deviceId.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  if (cleanId.length !== 8) {
    console.error('❌  Invalid Device ID. Device ID must be an 8-character code (e.g. 8A2F9B4D).');
    process.exit(1);
  }
  const checksum = shortHash(`${TRIAL_SECRET}:${cleanId}`, 6);
  return `ZYN-${cleanId}-${checksum}`;
}

const deviceId = process.argv[2];

if (!deviceId) {
  console.log('');
  console.log('  Usage: npm run generate:key <DEVICE_ID>');
  console.log('');
  console.log('  Example:');
  console.log('    npm run generate:key 8A2F9B4D');
  console.log('');
  console.log('  Ask your customer for their 8-character Device ID shown on');
  console.log('  their Trial Expired Screen or in App Settings.');
  console.log('');
  process.exit(0);
}

const key = generateLicenseKey(deviceId);

console.log('');
console.log('  ✅  Device-Bound License Key Generated!');
console.log('');
console.log(`  Device ID   : ${deviceId.toUpperCase()}`);
console.log(`  License Key : ${key}`);
console.log('');
console.log('  🔒  Note: This key will ONLY work on the device with Device ID ' + deviceId.toUpperCase() + '.');
console.log('      It will fail if shared with another device.');
console.log('');
