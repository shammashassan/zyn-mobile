/**
 * trial.service.ts
 *
 * Backward-compatible bridge delegating to subscription.service.ts.
 */

import {
  getDeviceId,
  initTrial,
  getTrialStartedAt,
  getSubscriptionStatus,
  activateSubscription,
  simulateTrialExpired,
  resetTrialTo10Days,
  isValidLegacyKey,
  isStoredLegacyKeyValid,
  type SubscriptionStatus,
} from './subscription.service';

export {
  getDeviceId,
  initTrial,
  getTrialStartedAt,
  simulateTrialExpired,
  resetTrialTo10Days,
};

export type TrialStatus = SubscriptionStatus;

export async function getTrialStatus(): Promise<TrialStatus> {
  return getSubscriptionStatus();
}

export async function activateWithKey(key: string): Promise<boolean> {
  const result = await activateSubscription(key);
  return result.success;
}

export async function isValidLicenseKey(input: string): Promise<boolean> {
  return isValidLegacyKey(input);
}

export async function isStoredKeyValidForDevice(input: string): Promise<boolean> {
  return isStoredLegacyKeyValid(input);
}
