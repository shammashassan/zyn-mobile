/**
 * subscription.service.ts
 *
 * Cloud-Managed & Offline-Resilient Subscription Management for ZynMobile.
 *
 * Architecture:
 * - Admin creates subscriptions in the web dashboard (Monthly or Yearly).
 * - App activates with an Activation Code (e.g. ZYN-8F4A2B) or QR code.
 * - Stored in hardware-backed expo-secure-store.
 * - Works OFFLINE until `expiresAt` with periodic online validation sync.
 * - 10-day local trial countdown preserved if not yet activated.
 * - Legacy device-bound license keys (ZYN-<DEVICE_ID>-<CHECKSUM>) supported.
 */

import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import { cancelTrialNotifications } from '@/lib/notifications';

// Standard Expo WebBrowser initialization to complete auth sessions on redirects
WebBrowser.maybeCompleteAuthSession();

// ──────────────────────────────────────────────
// Types & Constants
// ──────────────────────────────────────────────

export const DEFAULT_SERVER_URL =
  process.env.EXPO_PUBLIC_SERVER_URL ||
  process.env.EXPO_PUBLIC_API_URL ||
  (Platform.OS === 'android' ? 'http://192.168.1.5:3000' : 'http://localhost:3000');

export const TRIAL_DURATION_DAYS = 10;
const TRIAL_SECRET = process.env.EXPO_PUBLIC_TRIAL_SECRET || 'ZYN_ERP_SECRET_KEY_2026';

const SECURE_KEYS = {
  trialStartedAt: 'trial_started_at',
  activationKey: 'trial_activation_key', // legacy key
  deviceId: 'zynmobile_device_id',
  subscriptionData: 'zynmobile_subscription_data',
  serverUrl: 'zynmobile_server_url',
} as const;

export type SubscriptionStatusType =
  | 'ACTIVE'
  | 'SUSPENDED'
  | 'EXPIRED'
  | 'BLOCKED'
  | 'REVOKED'
  | 'TRIAL';

export interface StoredSubscriptionData {
  activationCode: string;
  customerName: string;
  customerPhone?: string;
  planName: string;
  interval: 'monthly' | 'annual' | 'lifetime';
  status: 'ACTIVE' | 'SUSPENDED' | 'EXPIRED' | 'BLOCKED' | 'REVOKED';
  expiresAt: string; // ISO string
  lastSyncedAt?: string; // ISO string
  deviceId: string;
  serverUrl?: string;
}

export interface SubscriptionStatus {
  deviceId: string;
  isActivated: boolean;
  isExpired: boolean;
  isSubscription: boolean;
  isSuspended: boolean;
  isBlocked: boolean;
  isRevoked: boolean;
  status: SubscriptionStatusType;
  daysRemaining: number;
  trialStartedAt: Date | null;
  expiresAt: Date | null;
  customerName?: string;
  customerPhone?: string;
  planName?: string;
  interval?: 'monthly' | 'annual' | 'lifetime';
  activationCode?: string;
  lastSyncedAt?: Date | null;
  serverUrl?: string;
}

// ──────────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────────

async function sha256(input: string): Promise<string> {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, input);
}

async function shortHash(input: string, length = 6): Promise<string> {
  const full = await sha256(input);
  return full.slice(0, length).toUpperCase();
}

/**
 * Get or create a permanent unique Device ID for this device installation.
 */
export async function getDeviceId(): Promise<string> {
  let id = await SecureStore.getItemAsync(SECURE_KEYS.deviceId);
  if (!id) {
    const randomBytes = await Crypto.getRandomBytesAsync(4);
    id = Array.from(randomBytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase();
    await SecureStore.setItemAsync(SECURE_KEYS.deviceId, id);
  }
  return id;
}

export async function getServerUrl(): Promise<string> {
  const stored = await SecureStore.getItemAsync(SECURE_KEYS.serverUrl);
  return stored || DEFAULT_SERVER_URL;
}

export async function setServerUrl(url: string): Promise<void> {
  await SecureStore.setItemAsync(SECURE_KEYS.serverUrl, url.trim().replace(/\/+$/, ''));
}

// ──────────────────────────────────────────────
// Legacy Offline Key Support
// ──────────────────────────────────────────────

export async function isValidLegacyKey(input: string): Promise<boolean> {
  const upper = input.trim().toUpperCase();
  const match = upper.match(/^ZYN-([A-Z0-9]{8})-([A-Z0-9]{6})$/);
  if (!match) return false;

  const [, keyDeviceId, checksum] = match;
  const currentDeviceId = await getDeviceId();
  if (keyDeviceId !== currentDeviceId) return false;

  const expectedChecksum = await shortHash(`${TRIAL_SECRET}:${keyDeviceId}`, 6);
  return expectedChecksum === checksum;
}

export async function isStoredLegacyKeyValid(input: string): Promise<boolean> {
  const upper = input.trim().toUpperCase();
  const match = upper.match(/^ZYN-([A-Z0-9]{8})-([A-Z0-9]{6})$/);
  if (!match) return false;
  const [, keyDeviceId] = match;
  const currentDeviceId = await getDeviceId();
  return keyDeviceId === currentDeviceId;
}

// ──────────────────────────────────────────────
// Subscription Lifecycle
// ──────────────────────────────────────────────

export async function initTrial(): Promise<void> {
  const existing = await SecureStore.getItemAsync(SECURE_KEYS.trialStartedAt);
  if (!existing) {
    await SecureStore.setItemAsync(SECURE_KEYS.trialStartedAt, new Date().toISOString());
  }
  await getDeviceId();
}

export async function getTrialStartedAt(): Promise<Date | null> {
  const stored = await SecureStore.getItemAsync(SECURE_KEYS.trialStartedAt);
  if (!stored) return null;
  const d = new Date(stored);
  return isNaN(d.getTime()) ? null : d;
}

/**
 * Parses raw input from user typing or QR scanner.
 * Supports:
 * - Simple code: "ZYN-8F4A2B"
 * - JSON: '{"code":"ZYN-8F4A2B","serverUrl":"https://..."}'
 * - URL: "https://domain.com/activate?code=ZYN-8F4A2B"
 */
export function parseActivationInput(raw: string): { code: string; serverUrl?: string } {
  const trimmed = raw.trim();

  // Try JSON (support case-insensitive keys: code/CODE, serverUrl/SERVERURL)
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const parsed = JSON.parse(trimmed);
      const codeVal = parsed.code || parsed.CODE;
      const urlVal = parsed.serverUrl || parsed.SERVERURL || parsed.server_url;
      if (codeVal) {
        return {
          code: String(codeVal).trim().toUpperCase(),
          serverUrl: urlVal ? String(urlVal).trim().replace(/\/+$/, '') : undefined,
        };
      }
    } catch {}
  }

  // Try URL
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    try {
      const url = new URL(trimmed);
      const codeParam = url.searchParams.get('code') || url.searchParams.get('c');
      if (codeParam) {
        return {
          code: codeParam.trim().toUpperCase(),
          serverUrl: url.origin,
        };
      }
    } catch {}
  }

  return { code: trimmed.toUpperCase() };
}

/**
 * Activates subscription with an Activation Code (or legacy key).
 */
export async function activateSubscription(
  rawInput: string,
  overrideServerUrl?: string
): Promise<{ success: boolean; error?: string; subscription?: StoredSubscriptionData }> {
  const { code, serverUrl: detectedServerUrl } = parseActivationInput(rawInput);
  const deviceId = await getDeviceId();

  if (!code) {
    return { success: false, error: 'Activation code is empty.' };
  }

  // Check if this is a legacy offline key
  if (await isValidLegacyKey(code)) {
    await SecureStore.setItemAsync(SECURE_KEYS.activationKey, code);
    await cancelTrialNotifications();
    return {
      success: true,
      subscription: {
        activationCode: code,
        customerName: 'Licensed User',
        planName: 'Lifetime License (Legacy)',
        interval: 'lifetime',
        status: 'ACTIVE',
        expiresAt: new Date(Date.now() + 3650 * 24 * 60 * 60 * 1000).toISOString(),
        deviceId,
      },
    };
  }

  // Online Cloud Activation
  const activeServerUrl =
    overrideServerUrl || detectedServerUrl || (await getServerUrl());

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);

    const res = await fetch(`${activeServerUrl}/api/v1/mobile/activate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        code,
        deviceId,
        deviceName: Platform.OS === 'android' ? 'ZynMobile Android' : 'ZynMobile iOS',
        platform: Platform.OS === 'android' ? 'android' : 'ios',
        appVersion: 'v1.0.0',
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    const data = await res.json().catch(() => null);

    if (!res.ok || !data?.success) {
      return {
        success: false,
        error: data?.error || `Server returned error (${res.status})`,
      };
    }

    const subData: StoredSubscriptionData = {
      activationCode: data.activationCode || code,
      customerName: data.customerName || 'Subscribed Store',
      customerPhone: data.customerPhone,
      planName: data.planName || 'Handheld ERP',
      interval: data.interval || 'monthly',
      status: 'ACTIVE',
      expiresAt: data.expiresAt,
      lastSyncedAt: new Date().toISOString(),
      deviceId,
      serverUrl: activeServerUrl,
    };

    await SecureStore.setItemAsync(SECURE_KEYS.subscriptionData, JSON.stringify(subData));
    await SecureStore.setItemAsync(SECURE_KEYS.serverUrl, activeServerUrl);
    await cancelTrialNotifications();

    return { success: true, subscription: subData };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    if (message.includes('abort')) {
      return {
        success: false,
        error: 'Connection timed out. Please check your network connection and server URL.',
      };
    }
    return {
      success: false,
      error: 'Could not connect to server. Please ensure the dashboard server is reachable.',
    };
  }
}

/**
 * Automatically activates subscription by logging in with store account credentials.
 * Binds device slot and retrieves active subscription without needing manual activation code or QR.
 */
export async function activateWithAccount(params: {
  email: string;
  password: string;
  serverUrl?: string;
  counterNumber?: number;
}): Promise<{ success: boolean; subscription?: StoredSubscriptionData; error?: string }> {
  const { email, password, serverUrl, counterNumber } = params;
  const deviceId = await getDeviceId();
  const activeServerUrl = serverUrl || (await getServerUrl());

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);

    const res = await fetch(`${activeServerUrl}/api/v1/mobile/account-activate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        password,
        deviceId,
        deviceName: `Counter ${counterNumber || 1}`,
        platform: Platform.OS,
        appVersion: 'v1.0.0',
        counterNumber,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);
    const data = await res.json().catch(() => null);

    if (!res.ok || !data?.success) {
      return {
        success: false,
        error: data?.error || 'Account activation failed. Please check your credentials.',
      };
    }

    const subData: StoredSubscriptionData = {
      activationCode: data.activationCode || 'ACCOUNT',
      customerName: data.customerName || 'Subscribed Store',
      customerPhone: data.customerPhone,
      planName: data.planName || 'Handheld ERP',
      interval: data.interval || 'monthly',
      status: 'ACTIVE',
      expiresAt: data.expiresAt,
      lastSyncedAt: new Date().toISOString(),
      deviceId,
      serverUrl: activeServerUrl,
    };

    await SecureStore.setItemAsync(SECURE_KEYS.subscriptionData, JSON.stringify(subData));
    await SecureStore.setItemAsync(SECURE_KEYS.serverUrl, activeServerUrl);
    await cancelTrialNotifications();

    return { success: true, subscription: subData };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    if (message.includes('abort')) {
      return {
        success: false,
        error: 'Connection timed out. Please check your network and server URL.',
      };
    }
    return {
      success: false,
      error: 'Could not connect to server. Please verify your internet connection.',
    };
  }
}

/**
 * Activates subscription using native Google Sign-In (Google Play Services bottom-sheet modal).
 * Binds device slot to the authenticated user's organization subscription.
 */
export async function activateWithGoogle(params?: {
  serverUrl?: string;
  counterNumber?: number;
}): Promise<{ success: boolean; subscription?: StoredSubscriptionData; error?: string }> {
  const activeServerUrl = params?.serverUrl || (await getServerUrl());
  const deviceId = await getDeviceId();
  const counterNumber = params?.counterNumber;

  try {
    const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
    GoogleSignin.configure({
      webClientId: webClientId || undefined,
      scopes: ['email', 'profile'],
      offlineAccess: true,
    });

    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const response = await GoogleSignin.signIn();

    const idToken = (response as any)?.data?.idToken || (response as any)?.idToken;
    const googleEmail = (response as any)?.data?.user?.email || (response as any)?.user?.email;

    if (!googleEmail && !idToken) {
      return { success: false, error: 'Could not retrieve Google account details.' };
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);

    const res = await fetch(`${activeServerUrl}/api/v1/mobile/account-activate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        idToken,
        googleEmail,
        deviceId,
        deviceName: `Counter ${counterNumber || 1}`,
        platform: Platform.OS,
        appVersion: 'v1.0.0',
        counterNumber,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);
    const data = await res.json().catch(() => null);

    if (!res.ok || !data?.success) {
      return {
        success: false,
        error: data?.error || 'Google activation failed. Please ensure your Google account has an active subscription.',
      };
    }

    const subData: StoredSubscriptionData = {
      activationCode: data.activationCode || 'GOOGLE',
      customerName: data.customerName || 'Subscribed Store',
      customerPhone: data.customerPhone,
      planName: data.planName || 'Handheld ERP',
      interval: data.interval || 'monthly',
      status: 'ACTIVE',
      expiresAt: data.expiresAt,
      lastSyncedAt: new Date().toISOString(),
      deviceId,
      serverUrl: activeServerUrl,
    };

    await SecureStore.setItemAsync(SECURE_KEYS.subscriptionData, JSON.stringify(subData));
    await SecureStore.setItemAsync(SECURE_KEYS.serverUrl, activeServerUrl);
    await cancelTrialNotifications();

    return { success: true, subscription: subData };
  } catch (err: any) {
    if (err?.code === statusCodes?.SIGN_IN_CANCELLED) {
      return { success: false, error: 'Google sign-in was canceled.' };
    } else if (err?.code === statusCodes?.IN_PROGRESS) {
      return { success: false, error: 'Google sign-in is already in progress.' };
    } else if (err?.code === statusCodes?.PLAY_SERVICES_NOT_AVAILABLE) {
      return { success: false, error: 'Google Play Services is not available on this device.' };
    }
    const message = err instanceof Error ? err.message : String(err);
    return {
      success: false,
      error: message.includes('abort') ? 'Connection timed out.' : (message || 'Failed to connect with Google.'),
    };
  }
}

/**
 * Validates the subscription with the server to pull latest status / renewals.
 * If offline, retains existing subscription until local `expiresAt`.
 */
export async function syncSubscription(
  overrideServerUrl?: string
): Promise<{ success: boolean; status?: SubscriptionStatusType; error?: string }> {
  const storedJson = await SecureStore.getItemAsync(SECURE_KEYS.subscriptionData);
  if (!storedJson) {
    return { success: false, error: 'No subscription is currently activated.' };
  }

  let subData: StoredSubscriptionData;
  try {
    subData = JSON.parse(storedJson);
  } catch {
    return { success: false, error: 'Corrupted subscription data.' };
  }

  const deviceId = await getDeviceId();
  const activeServerUrl =
    overrideServerUrl || subData.serverUrl || (await getServerUrl());

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    const res = await fetch(`${activeServerUrl}/api/v1/mobile/validate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        deviceId,
        code: subData.activationCode,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);
    const data = await res.json().catch(() => null);

    if (res.ok && data?.success) {
      subData.status = data.status;
      if (data.expiresAt) subData.expiresAt = data.expiresAt;
      if (data.customerName) subData.customerName = data.customerName;
      if (data.planName) subData.planName = data.planName;
      if (data.interval) subData.interval = data.interval;
      subData.lastSyncedAt = new Date().toISOString();

      await SecureStore.setItemAsync(SECURE_KEYS.subscriptionData, JSON.stringify(subData));
      return { success: true, status: data.status };
    }

    // Server says revoked or not found
    if (data?.status === 'REVOKED' || res.status === 404) {
      subData.status = 'REVOKED';
      await SecureStore.setItemAsync(SECURE_KEYS.subscriptionData, JSON.stringify(subData));
      return { success: false, status: 'REVOKED', error: data?.error || 'Subscription revoked.' };
    }

    return { success: false, error: data?.error || 'Validation failed.' };
  } catch {
    // Offline fallback: check if expiresAt is still in the future
    const now = new Date();
    const expiry = new Date(subData.expiresAt);
    if (now > expiry) {
      subData.status = 'EXPIRED';
      await SecureStore.setItemAsync(SECURE_KEYS.subscriptionData, JSON.stringify(subData));
      return { success: false, status: 'EXPIRED', error: 'Subscription expired (offline check).' };
    }

    // Keep active offline
    return { success: true, status: subData.status };
  }
}

/**
 * Gets full current subscription / trial status.
 */
export async function getSubscriptionStatus(): Promise<SubscriptionStatus> {
  const deviceId = await getDeviceId();

  // 1. Check Cloud-Managed Subscription
  const storedJson = await SecureStore.getItemAsync(SECURE_KEYS.subscriptionData);
  if (storedJson) {
    try {
      const sub: StoredSubscriptionData = JSON.parse(storedJson);
      const now = Date.now();
      const expiryDate = new Date(sub.expiresAt);
      const isPastExpiry = now >= expiryDate.getTime();

      let effectiveStatus: SubscriptionStatusType = sub.status;
      if (isPastExpiry && sub.status === 'ACTIVE') {
        effectiveStatus = 'EXPIRED';
      }

      const daysRemaining = Math.max(
        0,
        Math.ceil((expiryDate.getTime() - now) / (1000 * 60 * 60 * 24))
      );

      const isActivated =
        effectiveStatus === 'ACTIVE' && !isPastExpiry;

      return {
        deviceId,
        isActivated,
        isExpired: effectiveStatus === 'EXPIRED' || isPastExpiry,
        isSubscription: true,
        isSuspended: effectiveStatus === 'SUSPENDED',
        isBlocked: effectiveStatus === 'BLOCKED',
        isRevoked: effectiveStatus === 'REVOKED',
        status: effectiveStatus,
        daysRemaining,
        trialStartedAt: null,
        expiresAt: expiryDate,
        customerName: sub.customerName,
        customerPhone: sub.customerPhone,
        planName: sub.planName,
        interval: sub.interval,
        activationCode: sub.activationCode,
        lastSyncedAt: sub.lastSyncedAt ? new Date(sub.lastSyncedAt) : null,
        serverUrl: sub.serverUrl,
      };
    } catch {}
  }

  // 2. Check Legacy Offline Key
  const legacyKey = await SecureStore.getItemAsync(SECURE_KEYS.activationKey);
  if (legacyKey) {
    const isValid = await isStoredLegacyKeyValid(legacyKey);
    if (isValid) {
      return {
        deviceId,
        isActivated: true,
        isExpired: false,
        isSubscription: false,
        isSuspended: false,
        isBlocked: false,
        isRevoked: false,
        status: 'ACTIVE',
        daysRemaining: 999,
        trialStartedAt: null,
        expiresAt: null,
        planName: 'Lifetime License (Legacy)',
        activationCode: legacyKey,
      };
    }
    await SecureStore.deleteItemAsync(SECURE_KEYS.activationKey);
  }

  // 3. Fallback to 10-Day Local Trial
  const startedAt = await getTrialStartedAt();
  if (!startedAt) {
    return {
      deviceId,
      isActivated: false,
      isExpired: false,
      isSubscription: false,
      isSuspended: false,
      isBlocked: false,
      isRevoked: false,
      status: 'TRIAL',
      daysRemaining: TRIAL_DURATION_DAYS,
      trialStartedAt: null,
      expiresAt: null,
    };
  }

  const now = Date.now();
  const start = startedAt.getTime();

  // Clock rollback protection
  if (now < start) {
    return {
      deviceId,
      isActivated: false,
      isExpired: true,
      isSubscription: false,
      isSuspended: false,
      isBlocked: false,
      isRevoked: false,
      status: 'EXPIRED',
      daysRemaining: 0,
      trialStartedAt: startedAt,
      expiresAt: null,
    };
  }

  const elapsedDays = (now - start) / (1000 * 60 * 60 * 24);
  const daysRemaining = Math.max(0, Math.ceil(TRIAL_DURATION_DAYS - elapsedDays));
  const isExpired = elapsedDays >= TRIAL_DURATION_DAYS;

  return {
    deviceId,
    isActivated: false,
    isExpired,
    isSubscription: false,
    isSuspended: false,
    isBlocked: false,
    isRevoked: false,
    status: isExpired ? 'EXPIRED' : 'TRIAL',
    daysRemaining,
    trialStartedAt: startedAt,
    expiresAt: new Date(start + TRIAL_DURATION_DAYS * 24 * 60 * 60 * 1000),
  };
}

/**
 * Unlinks the current subscription from this device.
 */
export async function unlinkSubscription(): Promise<void> {
  await SecureStore.deleteItemAsync(SECURE_KEYS.subscriptionData);
  await SecureStore.deleteItemAsync(SECURE_KEYS.activationKey);
}

/**
 * Developer helper: Simulates expiration.
 */
export async function simulateTrialExpired(): Promise<void> {
  const elevenDaysAgo = new Date(Date.now() - 11 * 24 * 60 * 60 * 1000);
  await SecureStore.setItemAsync(SECURE_KEYS.trialStartedAt, elevenDaysAgo.toISOString());
  await SecureStore.deleteItemAsync(SECURE_KEYS.activationKey);
  await SecureStore.deleteItemAsync(SECURE_KEYS.subscriptionData);
}

/**
 * Developer helper: Resets trial back to 10 days.
 */
export async function resetTrialTo10Days(): Promise<void> {
  await SecureStore.setItemAsync(SECURE_KEYS.trialStartedAt, new Date().toISOString());
  await SecureStore.deleteItemAsync(SECURE_KEYS.activationKey);
  await SecureStore.deleteItemAsync(SECURE_KEYS.subscriptionData);
}
