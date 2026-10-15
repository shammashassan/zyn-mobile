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
import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import { cancelTrialNotifications } from '@/lib/notifications';
import { getSetting, setSetting, SETTINGS_KEYS } from '@/repositories/settings.repo';
import { useRoleStore } from '@/stores/roleStore';
import { setPin, verifyPin, hasPinSet } from '@/services/auth.service';

// Standard Expo WebBrowser initialization to complete auth sessions on redirects
WebBrowser.maybeCompleteAuthSession();

// ──────────────────────────────────────────────
// Types & Constants
// ──────────────────────────────────────────────

export const DEFAULT_SERVER_URL =
  process.env.EXPO_PUBLIC_SERVER_URL ||
  process.env.EXPO_PUBLIC_API_URL ||
  (Platform.OS === 'android' ? 'http://192.168.41.207:3000' : 'http://localhost:3000');

export const TRIAL_DURATION_DAYS = 10;
export const GRACE_PERIOD_DAYS = 3;
const TRIAL_SECRET = process.env.EXPO_PUBLIC_TRIAL_SECRET || 'ZYN_ERP_SECRET_KEY_2026';

const SECURE_KEYS = {
  trialStartedAt: 'trial_started_at',
  activationKey: 'trial_activation_key', // legacy key
  deviceId: 'zynmobile_device_id',
  subscriptionData: 'zynmobile_subscription_data',
  serverUrl: 'zynmobile_server_url',
  unlinkedByAdmin: 'zynmobile_unlinked_by_admin',
} as const;

export type SubscriptionStatusType =
  | 'ACTIVE'
  | 'SUSPENDED'
  | 'EXPIRED'
  | 'BLOCKED'
  | 'REVOKED'
  | 'UNREGISTERED'
  | 'TRIAL';

export interface WorkspaceOption {
  organizationId: string;
  name: string;
  slug?: string;
  planName: string;
  interval: string;
  currency?: string;
  slotsUsed: number;
  totalSlots: number;
}

export interface PendingAuthData {
  method: 'account' | 'google';
  email?: string;
  password?: string;
  serverUrl?: string;
  counterNumber?: number;
  googleEmail?: string;
  idToken?: string;
}

export interface ActivationResult {
  success: boolean;
  subscription?: StoredSubscriptionData;
  requiresWorkspaceSelection?: boolean;
  workspaces?: WorkspaceOption[];
  pendingAuth?: PendingAuthData;
  error?: string;
}

export interface StoredSubscriptionData {
  activationCode: string;
  customerName: string;
  customerPhone?: string;
  planName: string;
  interval: 'monthly' | 'annual' | 'lifetime';
  status: 'ACTIVE' | 'SUSPENDED' | 'EXPIRED' | 'BLOCKED' | 'REVOKED' | 'UNREGISTERED';
  expiresAt: string; // ISO string
  lastSyncedAt?: string; // ISO string
  deviceId: string;
  serverUrl?: string;
  accountEmail?: string;
  counterNumber?: number;
  counterName?: string;
  isCashierMode?: boolean;
  organizationId?: string;
}

export interface SubscriptionStatus {
  deviceId: string;
  isActivated: boolean;
  isExpired: boolean;
  isSubscription: boolean;
  isSuspended: boolean;
  isBlocked: boolean;
  isRevoked: boolean;
  isTrialExpired: boolean;
  isInGracePeriod: boolean;
  isPastGracePeriod: boolean;
  graceDaysRemaining: number;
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
  accountEmail?: string;
  counterNumber?: number;
  counterName?: string;
  isCashierMode?: boolean;
  organizationId?: string;
}

// ──────────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────────

export async function syncRemoteStoreProfile(data: {
  businessName?: string;
  customerName?: string;
  businessAddress?: string;
  businessPhone?: string;
  customerPhone?: string;
  taxId?: string;
  taxLabel?: string;
  taxRate?: string | number;
  taxEnabled?: boolean | string;
  currency?: string;
  currencySymbol?: string;
  counterNumber?: number;
  isCashierMode?: boolean;
  ownerPin?: string;
}): Promise<void> {
  try {
    const bizName = data.businessName || data.customerName;
    if (bizName) {
      await setSetting(SETTINGS_KEYS.businessName, bizName);
    }
    if (data.businessAddress) {
      await setSetting(SETTINGS_KEYS.address, data.businessAddress);
    }
    const phone = data.businessPhone || data.customerPhone;
    if (phone) {
      await setSetting(SETTINGS_KEYS.phone, phone);
    }
    if (data.taxId) {
      await setSetting(SETTINGS_KEYS.taxNumber, data.taxId);
    }
    if (data.taxLabel) {
      await setSetting(SETTINGS_KEYS.taxLabel, data.taxLabel);
    }
    if (data.taxRate !== undefined) {
      await setSetting(SETTINGS_KEYS.taxRate, String(data.taxRate));
    }
    if (data.taxEnabled !== undefined) {
      await setSetting(SETTINGS_KEYS.taxEnabled, String(data.taxEnabled));
    } else if (data.taxId) {
      await setSetting(SETTINGS_KEYS.taxEnabled, 'true');
    }
    if (data.currency) {
      await setSetting(SETTINGS_KEYS.businessCurrency, data.currency);
    }
    if (data.currencySymbol) {
      await setSetting(SETTINGS_KEYS.currencySymbol, data.currencySymbol);
    }
    if (data.counterNumber !== undefined) {
      await setSetting(
        SETTINGS_KEYS.counterNumber,
        data.counterNumber > 0 ? String(data.counterNumber) : null
      );
    }
    if (data.ownerPin && /^\d{4}$/.test(data.ownerPin)) {
      const pinMatches = await verifyPin(data.ownerPin);
      if (!pinMatches) {
        await setPin(data.ownerPin);
      }
    }
    if (data.isCashierMode !== undefined) {
      const pinConfigured = await hasPinSet();
      if (data.isCashierMode && !pinConfigured) {
        console.warn('Cannot enable Cashier Mode: No PIN configured on device or remote profile. Failing safe to Owner Mode.');
        useRoleStore.getState().setCashierMode(false);
      } else {
        useRoleStore.getState().setCashierMode(Boolean(data.isCashierMode));
      }
    }
  } catch (err) {
    console.error('Error applying remote store profile to local settings:', err);
  }
}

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
  if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('{\\"') && trimmed.endsWith('\\"}'))) {
    try {
      const unescaped = trimmed.startsWith('{\\"') ? JSON.parse(`"${trimmed}"`) : trimmed;
      const parsed = typeof unescaped === 'string' ? JSON.parse(unescaped) : unescaped;
      const codeVal = parsed.code || parsed.CODE || parsed.activationCode || parsed.ACTIVATION_CODE;
      let urlVal = parsed.serverUrl || parsed.SERVERURL || parsed.server_url || parsed.SERVER_URL;

      // If urlVal points to localhost/127.0.0.1 on physical Android device, replace with default LAN server
      if (urlVal && Platform.OS === 'android' && (urlVal.includes('localhost') || urlVal.includes('127.0.0.1'))) {
        urlVal = DEFAULT_SERVER_URL;
      }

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
        let serverOrigin = url.origin;
        if (Platform.OS === 'android' && (serverOrigin.includes('localhost') || serverOrigin.includes('127.0.0.1'))) {
          serverOrigin = DEFAULT_SERVER_URL;
        }
        return {
          code: codeParam.trim().toUpperCase(),
          serverUrl: serverOrigin,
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
        productId: 'zyn_mobile',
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
      customerName: data.businessName || data.customerName || 'HAKT TECHNOLOGIES',
      customerPhone: data.businessPhone || data.customerPhone,
      planName: data.planName || 'Handheld ERP',
      interval: data.interval || 'monthly',
      status: 'ACTIVE',
      expiresAt: data.expiresAt,
      lastSyncedAt: new Date().toISOString(),
      deviceId,
      serverUrl: activeServerUrl,
      counterNumber: data.counterNumber,
      counterName: data.counterName,
      isCashierMode: data.isCashierMode,
    };

    await SecureStore.setItemAsync(SECURE_KEYS.subscriptionData, JSON.stringify(subData));
    await SecureStore.setItemAsync(SECURE_KEYS.serverUrl, activeServerUrl);
    await SecureStore.deleteItemAsync(SECURE_KEYS.unlinkedByAdmin);
    await syncRemoteStoreProfile(data);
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
  organizationId?: string;
}): Promise<ActivationResult> {
  const { email, password, serverUrl, counterNumber, organizationId } = params;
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
        organizationId,
        productId: 'zyn_mobile',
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

    // Multiple workspaces found and user needs to choose
    if (data?.requiresWorkspaceSelection && Array.isArray(data?.workspaces)) {
      return {
        success: true,
        requiresWorkspaceSelection: true,
        workspaces: data.workspaces,
        pendingAuth: {
          method: 'account',
          email: email.trim().toLowerCase(),
          password,
          serverUrl: activeServerUrl,
          counterNumber,
        },
      };
    }

    const subData: StoredSubscriptionData = {
      activationCode: data.activationCode || 'ACCOUNT',
      customerName: data.businessName || data.customerName || 'HAKT TECHNOLOGIES',
      customerPhone: data.businessPhone || data.customerPhone,
      planName: data.planName || 'Handheld ERP',
      interval: data.interval || 'monthly',
      status: 'ACTIVE',
      expiresAt: data.expiresAt,
      lastSyncedAt: new Date().toISOString(),
      deviceId,
      serverUrl: activeServerUrl,
      counterNumber: data.counterNumber,
      counterName: data.counterName,
      isCashierMode: data.isCashierMode,
      organizationId: data.organizationId,
    };

    await SecureStore.setItemAsync(SECURE_KEYS.subscriptionData, JSON.stringify(subData));
    await SecureStore.setItemAsync(SECURE_KEYS.serverUrl, activeServerUrl);
    await SecureStore.deleteItemAsync(SECURE_KEYS.unlinkedByAdmin);
    await syncRemoteStoreProfile(data);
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
  organizationId?: string;
  googleEmail?: string;
  idToken?: string;
}): Promise<ActivationResult> {
  const activeServerUrl = params?.serverUrl || (await getServerUrl());
  const deviceId = await getDeviceId();
  const counterNumber = params?.counterNumber;
  const organizationId = params?.organizationId;

  try {
    let idToken = params?.idToken;
    let googleEmail = params?.googleEmail;

    // Only prompt native Google Sign-In if we don't already have tokens from a previous step
    if (!idToken && !googleEmail) {
      const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
      GoogleSignin.configure({
        webClientId: webClientId || undefined,
        scopes: ['email', 'profile'],
        offlineAccess: true,
      });

      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });

      // Clear previous cached session to let user choose account
      try {
        await GoogleSignin.signOut();
      } catch {}

      const response = await GoogleSignin.signIn();

      idToken = (response as any)?.data?.idToken || (response as any)?.idToken;
      googleEmail = (response as any)?.data?.user?.email || (response as any)?.user?.email;
    }

    if (!googleEmail && !idToken) {
      try {
        await GoogleSignin.signOut();
      } catch {}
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
        organizationId,
        productId: 'zyn_mobile',
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);
    const data = await res.json().catch(() => null);

    if (!res.ok || !data?.success) {
      try {
        await GoogleSignin.signOut();
      } catch {}
      return {
        success: false,
        error: data?.error || 'Google activation failed. Please ensure your Google account has an active subscription.',
      };
    }

    // Multiple workspaces found and user needs to choose
    if (data?.requiresWorkspaceSelection && Array.isArray(data?.workspaces)) {
      return {
        success: true,
        requiresWorkspaceSelection: true,
        workspaces: data.workspaces,
        pendingAuth: {
          method: 'google',
          serverUrl: activeServerUrl,
          counterNumber,
          googleEmail,
          idToken,
        },
      };
    }

    const subData: StoredSubscriptionData = {
      activationCode: data.activationCode || 'GOOGLE',
      customerName: data.businessName || data.customerName || 'HAKT TECHNOLOGIES',
      customerPhone: data.businessPhone || data.customerPhone,
      planName: data.planName || 'Handheld ERP',
      interval: data.interval || 'monthly',
      status: 'ACTIVE',
      expiresAt: data.expiresAt,
      lastSyncedAt: new Date().toISOString(),
      deviceId,
      serverUrl: activeServerUrl,
      counterNumber: data.counterNumber,
      counterName: data.counterName,
      isCashierMode: data.isCashierMode,
      organizationId: data.organizationId,
    };

    await SecureStore.setItemAsync(SECURE_KEYS.subscriptionData, JSON.stringify(subData));
    await SecureStore.setItemAsync(SECURE_KEYS.serverUrl, activeServerUrl);
    await SecureStore.deleteItemAsync(SECURE_KEYS.unlinkedByAdmin);
    await syncRemoteStoreProfile(data);
    await cancelTrialNotifications();

    return { success: true, subscription: subData };
  } catch (err: any) {
    try {
      await GoogleSignin.signOut();
    } catch {}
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
 * Completes pending workspace activation once user chooses an organization from the workspace selector.
 */
export async function completeWorkspaceActivation(
  pendingAuth: PendingAuthData,
  organizationId: string
): Promise<ActivationResult> {
  if (pendingAuth.method === 'google') {
    return activateWithGoogle({
      serverUrl: pendingAuth.serverUrl,
      counterNumber: pendingAuth.counterNumber,
      organizationId,
      googleEmail: pendingAuth.googleEmail,
      idToken: pendingAuth.idToken,
    });
  } else {
    return activateWithAccount({
      email: pendingAuth.email!,
      password: pendingAuth.password!,
      serverUrl: pendingAuth.serverUrl,
      counterNumber: pendingAuth.counterNumber,
      organizationId,
    });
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

    const isSpecialCode =
      !subData.activationCode ||
      subData.activationCode === 'ACCOUNT' ||
      subData.activationCode === 'GOOGLE' ||
      subData.activationCode === 'ACTIVE' ||
      subData.activationCode.startsWith('ZYN-PAIR-');

    const res = await fetch(`${activeServerUrl}/api/v1/mobile/validate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        deviceId,
        code: isSpecialCode ? undefined : subData.activationCode,
        productId: 'zyn_mobile',
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);
    const data = await res.json().catch(() => null);

    if (res.ok && data?.success) {
      if (data.status === 'BLOCKED') {
        subData.status = 'BLOCKED';
        await SecureStore.setItemAsync(SECURE_KEYS.subscriptionData, JSON.stringify(subData));
        return { success: false, status: 'BLOCKED', error: data?.error || 'Device has been blocked by administrator.' };
      }
      if (data.status === 'SUSPENDED') {
        subData.status = 'SUSPENDED';
        await SecureStore.setItemAsync(SECURE_KEYS.subscriptionData, JSON.stringify(subData));
        return { success: false, status: 'SUSPENDED', error: data?.error || 'Subscription has been suspended by administrator.' };
      }
      if (data.status === 'EXPIRED') {
        subData.status = 'EXPIRED';
        await SecureStore.setItemAsync(SECURE_KEYS.subscriptionData, JSON.stringify(subData));
        return { success: false, status: 'EXPIRED', error: 'Subscription has expired.' };
      }

      subData.status = data.status || 'ACTIVE';
      if (data.expiresAt) subData.expiresAt = data.expiresAt;
      if (data.customerName) subData.customerName = data.customerName;
      if (data.businessName) subData.customerName = data.businessName;
      if (data.planName) subData.planName = data.planName;
      if (data.interval) subData.interval = data.interval;
      if (data.accountEmail) subData.accountEmail = data.accountEmail;
      if (data.counterName) subData.counterName = data.counterName;
      if (data.counterNumber !== undefined) subData.counterNumber = data.counterNumber;

      // Always synchronize Master / Terminal Override PIN if present in server validation payload
      if (data.ownerPin && /^\d{4}$/.test(data.ownerPin)) {
        const pinMatches = await verifyPin(data.ownerPin);
        if (!pinMatches) {
          await setPin(data.ownerPin);
        }
      }

      // Cashier Mode Fail-Safe: Never lock terminal if no PIN is configured anywhere
      const pinConfigured = await hasPinSet();
      const targetCashierMode = Boolean(data.isCashierMode);
      if (targetCashierMode && !pinConfigured) {
        console.warn('Cannot enable Cashier Mode: No PIN configured on device or remote profile. Failing safe to Owner Mode.');
        subData.isCashierMode = false;
        useRoleStore.getState().setCashierMode(false);
      } else if (data.isCashierMode !== undefined) {
        subData.isCashierMode = targetCashierMode;
        useRoleStore.getState().setCashierMode(targetCashierMode);
      }
      subData.lastSyncedAt = new Date().toISOString();

      await SecureStore.setItemAsync(SECURE_KEYS.subscriptionData, JSON.stringify(subData));
      const serverVersion = data.remoteConfigVersion ?? 1;
      const lastAppliedVersion = Number((await getSetting('applied_remote_config_version')) ?? '0');
      if (serverVersion > lastAppliedVersion) {
        await syncRemoteStoreProfile(data);
        await setSetting('applied_remote_config_version', String(serverVersion));
      }
      return { success: true, status: subData.status };
    }

    // Server says device unregistered (disconnected by admin) or HTTP 404
    if (res.status === 404 || data?.status === 'UNREGISTERED') {
      await unlinkSubscription('admin_unlinked');
      return {
        success: false,
        status: 'UNREGISTERED',
        error: data?.error || 'Device has been disconnected by administrator.',
      };
    }

    // Server says revoked or canceled
    if (data?.status === 'REVOKED' || data?.status === 'CANCELED') {
      await unlinkSubscription('admin_unlinked');
      return {
        success: false,
        status: 'REVOKED',
        error: data?.error || 'Subscription has been revoked or canceled.',
      };
    }

    // Device blocked or suspended returned via status response
    if (data?.status === 'BLOCKED') {
      subData.status = 'BLOCKED';
      await SecureStore.setItemAsync(SECURE_KEYS.subscriptionData, JSON.stringify(subData));
      return { success: false, status: 'BLOCKED', error: data?.error || 'Device has been blocked by administrator.' };
    }

    if (data?.status === 'SUSPENDED') {
      subData.status = 'SUSPENDED';
      await SecureStore.setItemAsync(SECURE_KEYS.subscriptionData, JSON.stringify(subData));
      return { success: false, status: 'SUSPENDED', error: data?.error || 'Subscription suspended by administrator.' };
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

  // 0. Check if device was explicitly unlinked by cloud administrator
  const isUnlinkedByAdmin = await SecureStore.getItemAsync(SECURE_KEYS.unlinkedByAdmin);
  if (isUnlinkedByAdmin === 'true') {
    return {
      deviceId,
      isActivated: false,
      isExpired: true,
      isSubscription: true,
      isSuspended: false,
      isBlocked: false,
      isRevoked: true,
      isTrialExpired: false,
      isInGracePeriod: false,
      isPastGracePeriod: false,
      graceDaysRemaining: 0,
      status: 'UNREGISTERED',
      daysRemaining: 0,
      trialStartedAt: null,
      expiresAt: null,
      planName: 'Terminal Unlinked',
    };
  }

  // 1. Check Cloud-Managed Subscription
  const storedJson = await SecureStore.getItemAsync(SECURE_KEYS.subscriptionData);
  if (storedJson) {
    try {
      const sub: StoredSubscriptionData = JSON.parse(storedJson);
      const now = Date.now();
      const expiryDate = new Date(sub.expiresAt);
      const expiryTime = expiryDate.getTime();
      const isPastExpiry = now >= expiryTime;
      const gracePeriodExpiry = expiryTime + GRACE_PERIOD_DAYS * 24 * 60 * 60 * 1000;
      const isInGracePeriod = isPastExpiry && now < gracePeriodExpiry;
      const isPastGracePeriod = now >= gracePeriodExpiry;
      const graceDaysRemaining = isInGracePeriod
        ? Math.max(1, Math.ceil((gracePeriodExpiry - now) / (1000 * 60 * 60 * 24)))
        : 0;

      let effectiveStatus: SubscriptionStatusType = sub.status;
      if (isPastExpiry && sub.status === 'ACTIVE') {
        effectiveStatus = 'EXPIRED';
      }

      const daysRemaining = Math.max(
        0,
        Math.ceil((expiryTime - now) / (1000 * 60 * 60 * 24))
      );

      // During 3-day grace period, the terminal remains operational (isActivated = true)
      // so cashiers can continue billing while seeing the top warning banner.
      const isActivated =
        (effectiveStatus === 'ACTIVE' && !isPastExpiry) ||
        (effectiveStatus === 'ACTIVE' && isInGracePeriod);

      return {
        deviceId,
        isActivated,
        isExpired: effectiveStatus === 'EXPIRED' || isPastExpiry,
        isSubscription: true,
        isSuspended: effectiveStatus === 'SUSPENDED',
        isBlocked: effectiveStatus === 'BLOCKED',
        isRevoked: effectiveStatus === 'REVOKED',
        isTrialExpired: false,
        isInGracePeriod,
        isPastGracePeriod,
        graceDaysRemaining,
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
        accountEmail: sub.accountEmail,
        counterNumber: sub.counterNumber,
        counterName: sub.counterName,
        isCashierMode: sub.isCashierMode,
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
        isTrialExpired: false,
        isInGracePeriod: false,
        isPastGracePeriod: false,
        graceDaysRemaining: 0,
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
      isTrialExpired: false,
      isInGracePeriod: false,
      isPastGracePeriod: false,
      graceDaysRemaining: 0,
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
      isTrialExpired: true,
      isInGracePeriod: false,
      isPastGracePeriod: false,
      graceDaysRemaining: 0,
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
    isTrialExpired: isExpired,
    isInGracePeriod: false,
    isPastGracePeriod: false,
    graceDaysRemaining: 0,
    status: isExpired ? 'EXPIRED' : 'TRIAL',
    daysRemaining,
    trialStartedAt: startedAt,
    expiresAt: new Date(start + TRIAL_DURATION_DAYS * 24 * 60 * 60 * 1000),
  };
}

export async function getSubscriptionData(): Promise<StoredSubscriptionData | null> {
  const storedJson = await SecureStore.getItemAsync(SECURE_KEYS.subscriptionData);
  if (!storedJson) return null;
  try {
    return JSON.parse(storedJson);
  } catch {
    return null;
  }
}

/**
 * Unlinks the current subscription from this device.
 */
export async function unlinkSubscription(reason?: 'admin_unlinked' | 'user_manual'): Promise<void> {
  // If user signed out manually, notify the server to release the device slot immediately
  if (reason === 'user_manual' || !reason) {
    try {
      const deviceId = await getDeviceId();
      const serverUrl = await getServerUrl();
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      const subData = await getSubscriptionData();
      await fetch(`${serverUrl}/api/v1/mobile/deactivate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ deviceId, code: subData?.activationCode }),
        signal: controller.signal,
      }).catch(() => {});
      clearTimeout(timeoutId);
    } catch {}
  }

  await SecureStore.deleteItemAsync(SECURE_KEYS.subscriptionData);
  await SecureStore.deleteItemAsync(SECURE_KEYS.activationKey);
  if (reason === 'admin_unlinked') {
    await SecureStore.setItemAsync(SECURE_KEYS.unlinkedByAdmin, 'true');
  }
  try {
    await GoogleSignin.signOut();
  } catch {}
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

/**
 * Checks whether this device is currently registered with a cloud subscription.
 */
export async function isDeviceRegistered(): Promise<boolean> {
  const stored = await SecureStore.getItemAsync(SECURE_KEYS.subscriptionData);
  const unlinked = await SecureStore.getItemAsync(SECURE_KEYS.unlinkedByAdmin);
  return Boolean(stored) || unlinked === 'true';
}

/**
 * Actively checks this device installation against the dashboard server.
 * If disconnected, revoked, blocked, or suspended by an admin, updates local SecureStore
 * and returns the authorization verdict.
 */
export async function verifyDeviceWithServer(): Promise<{
  isAuthorized: boolean;
  status: SubscriptionStatusType;
  message?: string;
}> {
  const unlinked = await SecureStore.getItemAsync(SECURE_KEYS.unlinkedByAdmin);
  if (unlinked === 'true') {
    // Actively verify with server to check if device is registered and active
    try {
      const deviceId = await getDeviceId();
      const serverUrl = await getServerUrl();
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);
      const res = await fetch(`${serverUrl}/api/v1/mobile/validate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ deviceId, productId: 'zyn_mobile' }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      const data = await res.json().catch(() => null);

      if (res.ok && data?.success && data?.status === 'ACTIVE') {
        const restoredSubData: StoredSubscriptionData = {
          activationCode: data.activationCode || 'ACTIVE',
          customerName: data.businessName || data.customerName || 'HAKT TECHNOLOGIES',
          customerPhone: data.businessPhone || data.customerPhone,
          planName: data.planName || 'Handheld ERP',
          interval: data.interval || 'monthly',
          status: 'ACTIVE',
          expiresAt: data.expiresAt,
          lastSyncedAt: new Date().toISOString(),
          deviceId,
          serverUrl,
          counterNumber: data.counterNumber,
          counterName: data.counterName,
          isCashierMode: data.isCashierMode,
        };
        await SecureStore.setItemAsync(SECURE_KEYS.subscriptionData, JSON.stringify(restoredSubData));
        await SecureStore.deleteItemAsync(SECURE_KEYS.unlinkedByAdmin);
        await syncRemoteStoreProfile(data);
        return {
          isAuthorized: true,
          status: 'ACTIVE',
        };
      }
    } catch {
      // Offline fallback
    }

    return {
      isAuthorized: false,
      status: 'UNREGISTERED',
      message: 'Terminal unlinked by administrator.',
    };
  }

  const storedJson = await SecureStore.getItemAsync(SECURE_KEYS.subscriptionData);
  if (!storedJson) {
    const status = await getSubscriptionStatus();
    return {
      isAuthorized: !status.isExpired && !status.isRevoked,
      status: status.status,
    };
  }

  const result = await syncSubscription();
  if (!result.success) {
    return {
      isAuthorized: false,
      status: result.status || 'UNREGISTERED',
      message: result.error,
    };
  }

  const isAuthorized = result.status === 'ACTIVE';
  return {
    isAuthorized,
    status: result.status || 'ACTIVE',
  };
}
