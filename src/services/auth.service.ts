import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import * as LocalAuthentication from 'expo-local-authentication';
import { uuid } from '@/lib/uuid';

const PIN_HASH_KEY = 'zynmobile_pin_hash';
const PIN_SALT_KEY = 'zynmobile_pin_salt';

// bcrypt/argon2 aren't available in the managed Expo runtime without a
// native module outside this project's dependency footprint; SHA-256 with a
// random per-install salt (both held in the hardware-backed secure store,
// never in SQLite/MMKV) is the documented fallback the PRD's §6 allows
// ("bcrypt-compatible or otherwise, e.g. a WebCrypto/Argon2-based
// alternative"). A 4-digit PIN's small keyspace means the meaningful
// defense here is the 5-attempt/30s lockout in the lock screen, not the
// hash algorithm.
async function getOrCreateSalt(): Promise<string> {
  let salt = await SecureStore.getItemAsync(PIN_SALT_KEY);
  if (!salt) {
    salt = uuid();
    await SecureStore.setItemAsync(PIN_SALT_KEY, salt);
  }
  return salt;
}

async function hashPin(pin: string, salt: string): Promise<string> {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${pin}`);
}

export async function setPin(pin: string): Promise<void> {
  const salt = await getOrCreateSalt();
  const hash = await hashPin(pin, salt);
  await SecureStore.setItemAsync(PIN_HASH_KEY, hash);
}

export async function clearPin(): Promise<void> {
  await SecureStore.deleteItemAsync(PIN_HASH_KEY);
}

export async function hasPinSet(): Promise<boolean> {
  const hash = await SecureStore.getItemAsync(PIN_HASH_KEY);
  return !!hash;
}

export async function verifyPin(inputPin: string): Promise<boolean> {
  const storedHash = await SecureStore.getItemAsync(PIN_HASH_KEY);
  if (!storedHash) return false;
  const salt = await getOrCreateSalt();
  const inputHash = await hashPin(inputPin, salt);
  return inputHash === storedHash;
}

export async function isBiometricAvailable(): Promise<boolean> {
  const hasHardware = await LocalAuthentication.hasHardwareAsync();
  const isEnrolled = await LocalAuthentication.isEnrolledAsync();
  return hasHardware && isEnrolled;
}

export async function attemptBiometric(): Promise<boolean> {
  const result = await LocalAuthentication.authenticateAsync({
    promptMessage: 'Unlock ZynMobile',
    fallbackLabel: 'Use PIN',
    cancelLabel: 'Cancel',
  });
  return result.success;
}
