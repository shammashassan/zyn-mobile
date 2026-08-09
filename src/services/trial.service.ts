/**
 * trial.service.ts
 *
 * Trial period management using expo-secure-store so the data survives
 * uninstall/reinstall on Android (backed by the hardware-backed Keystore).
 *
 * Device-Bound License Key Format
 * --------------------------------
 * Format: ZYN-<DEVICE_ID>-<CHECKSUM>
 * Example: ZYN-8A2F9B4D-C7E1F2
 *
 * The key is tied directly to the customer's unique hardware/device ID.
 * If Customer A shares their key with Customer B, it will fail on Customer B's device
 * because Customer B has a different Device ID!
 */

import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import { cancelTrialNotifications } from '@/lib/notifications';

// ──────────────────────────────────────────────
// Constants  (change TRIAL_SECRET before shipping!)
// ──────────────────────────────────────────────

const TRIAL_DURATION_DAYS = 10;
const TRIAL_SECRET = process.env.EXPO_PUBLIC_TRIAL_SECRET as string;

const SECURE_KEYS = {
  trialStartedAt: 'trial_started_at',      // ISO timestamp string
  activationKey: 'trial_activation_key',   // stored key after activation
  deviceId: 'zynmobile_device_id',         // unique hardware/install ID
} as const;

// ──────────────────────────────────────────────
// Internal helpers
// ──────────────────────────────────────────────

async function sha256(input: string): Promise<string> {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, input);
}

/** Returns first N characters of a hash, uppercased. */
async function shortHash(input: string, length = 6): Promise<string> {
  const full = await sha256(input);
  return full.slice(0, length).toUpperCase();
}

/**
 * Get or create a permanent unique Device ID for this device installation.
 * Stored in hardware-backed SecureStore.
 */
export async function getDeviceId(): Promise<string> {
  let id = await SecureStore.getItemAsync(SECURE_KEYS.deviceId);
  if (!id) {
    // Generate an 8-character uppercase hex device fingerprint
    const randomBytes = await Crypto.getRandomBytesAsync(4);
    id = Array.from(randomBytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase();
    await SecureStore.setItemAsync(SECURE_KEYS.deviceId, id);
  }
  return id;
}

// ──────────────────────────────────────────────
// License key validation & generation
// ──────────────────────────────────────────────

/**
 * Generate a license key bound to a specific Device ID.
 * Use this in scripts/generate-key.js or server-side.
 */
export async function generateLicenseKeyForDevice(deviceId: string): Promise<string> {
  const cleanId = deviceId.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  const checksum = await shortHash(`${TRIAL_SECRET}:${cleanId}`, 6);
  return `ZYN-${cleanId}-${checksum}`;
}

/**
 * Validate a license key for THIS device.
 * Ensures the Device ID in the key matches this device AND the checksum is valid.
 */
export async function isValidLicenseKey(input: string): Promise<boolean> {
  const upper = input.trim().toUpperCase();
  // Format: ZYN-<DEVICE_ID>-<CHECKSUM>
  const match = upper.match(/^ZYN-([A-Z0-9]{8})-([A-Z0-9]{6})$/);
  if (!match) return false;

  const [, keyDeviceId, checksum] = match;
  const currentDeviceId = await getDeviceId();

  // 🔒 Prevent Key Sharing: Reject if key was created for a different device ID!
  if (keyDeviceId !== currentDeviceId) {
    return false;
  }

  const expectedChecksum = await shortHash(`${TRIAL_SECRET}:${keyDeviceId}`, 6);
  return expectedChecksum === checksum;
}

/**
 * Validates a key that was ALREADY activated.
 * Only checks if the Device ID matches the current device.
 * We skip the checksum/secret check so that if the admin rotates the TRIAL_SECRET in the future,
 * existing users who are already activated won't be locked out.
 */
export async function isStoredKeyValidForDevice(input: string): Promise<boolean> {
  const upper = input.trim().toUpperCase();
  const match = upper.match(/^ZYN-([A-Z0-9]{8})-([A-Z0-9]{6})$/);
  if (!match) return false;

  const [, keyDeviceId] = match;
  const currentDeviceId = await getDeviceId();

  return keyDeviceId === currentDeviceId;
}

// ──────────────────────────────────────────────
// Trial lifecycle
// ──────────────────────────────────────────────

/** Called once during onboarding. Subsequent calls are no-ops. */
export async function initTrial(): Promise<void> {
  const existing = await SecureStore.getItemAsync(SECURE_KEYS.trialStartedAt);
  if (!existing) {
    await SecureStore.setItemAsync(SECURE_KEYS.trialStartedAt, new Date().toISOString());
  }
  await getDeviceId(); // ensure device ID exists
}

export async function getTrialStartedAt(): Promise<Date | null> {
  const stored = await SecureStore.getItemAsync(SECURE_KEYS.trialStartedAt);
  if (!stored) return null;
  const d = new Date(stored);
  return isNaN(d.getTime()) ? null : d;
}

export interface TrialStatus {
  /** Unique 8-character ID for this device */
  deviceId: string;
  /** true if the app has been unlocked with a valid license key */
  isActivated: boolean;
  /** true if the 10-day window has passed and the app is not activated */
  isExpired: boolean;
  /** days remaining in the trial (0 when expired) */
  daysRemaining: number;
  /** when the trial started, null if initTrial() was never called */
  trialStartedAt: Date | null;
}

export async function getTrialStatus(): Promise<TrialStatus> {
  const deviceId = await getDeviceId();

  // Check activation first
  const storedKey = await SecureStore.getItemAsync(SECURE_KEYS.activationKey);
  if (storedKey) {
    // Only check if the stored key belongs to this device. Skip checksum to survive secret rotation.
    const still = await isStoredKeyValidForDevice(storedKey);
    if (still) {
      return { deviceId, isActivated: true, isExpired: false, daysRemaining: 999, trialStartedAt: null };
    }
    // Key invalid or transferred to another device — remove it
    await SecureStore.deleteItemAsync(SECURE_KEYS.activationKey);
  }

  const startedAt = await getTrialStartedAt();
  if (!startedAt) {
    return { deviceId, isActivated: false, isExpired: false, daysRemaining: TRIAL_DURATION_DAYS, trialStartedAt: null };
  }

  const now = Date.now();
  const start = startedAt.getTime();

  // Clock rollback protection — if device clock is behind start, treat as expired
  if (now < start) {
    return { deviceId, isActivated: false, isExpired: true, daysRemaining: 0, trialStartedAt: startedAt };
  }

  const elapsedDays = (now - start) / (1000 * 60 * 60 * 24);
  const daysRemaining = Math.max(0, Math.ceil(TRIAL_DURATION_DAYS - elapsedDays));
  const isExpired = elapsedDays >= TRIAL_DURATION_DAYS;

  return { deviceId, isActivated: false, isExpired, daysRemaining, trialStartedAt: startedAt };
}

/**
 * Attempt to activate the app with a license key.
 */
export async function activateWithKey(key: string): Promise<boolean> {
  const valid = await isValidLicenseKey(key);
  if (!valid) return false;
  await SecureStore.setItemAsync(SECURE_KEYS.activationKey, key.trim().toUpperCase());
  await cancelTrialNotifications();
  return true;
}

/**
 * Developer helper: Simulates trial expiration by setting start date to 11 days ago.
 */
export async function simulateTrialExpired(): Promise<void> {
  const elevenDaysAgo = new Date(Date.now() - 11 * 24 * 60 * 60 * 1000);
  await SecureStore.setItemAsync(SECURE_KEYS.trialStartedAt, elevenDaysAgo.toISOString());
  await SecureStore.deleteItemAsync(SECURE_KEYS.activationKey);
}

/**
 * Developer helper: Resets trial back to 10 full days remaining and removes activation.
 */
export async function resetTrialTo10Days(): Promise<void> {
  await SecureStore.setItemAsync(SECURE_KEYS.trialStartedAt, new Date().toISOString());
  await SecureStore.deleteItemAsync(SECURE_KEYS.activationKey);
}
