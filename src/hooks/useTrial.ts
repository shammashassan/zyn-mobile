import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getSubscriptionStatus,
  activateSubscription,
  activateWithAccount,
  activateWithGoogle,
  completeWorkspaceActivation,
  syncSubscription,
  unlinkSubscription,
  verifyDeviceWithServer,
  simulateTrialExpired,
  resetTrialTo10Days,
  type SubscriptionStatus,
  type StoredSubscriptionData,
  type WorkspaceOption,
  type PendingAuthData,
  type ActivationResult,
} from '@/services/subscription.service';

export const TRIAL_QUERY_KEY = ['subscription', 'status'];

export function useTrialStatus() {
  return useQuery<SubscriptionStatus>({
    queryKey: TRIAL_QUERY_KEY,
    queryFn: getSubscriptionStatus,
    // Re-check periodically while the app is open so the gate reacts
    // if a subscription expires or is updated.
    refetchInterval: 5 * 60 * 1000,
    staleTime: 60 * 1000,
  });
}

export const useSubscriptionStatus = useTrialStatus;

export function useActivateSubscription() {
  const queryClient = useQueryClient();
  return useMutation<
    { success: boolean; error?: string; subscription?: StoredSubscriptionData },
    Error,
    { code: string; serverUrl?: string } | string
  >({
    mutationFn: (param) => {
      const code = typeof param === 'string' ? param : param.code;
      const serverUrl = typeof param === 'string' ? undefined : param.serverUrl;
      return activateSubscription(code, serverUrl);
    },
    onSuccess: (result) => {
      if (result.success) {
        queryClient.invalidateQueries({ queryKey: TRIAL_QUERY_KEY });
      }
    },
  });
}

export function useActivateWithAccount() {
  const queryClient = useQueryClient();
  return useMutation<
    ActivationResult,
    Error,
    { email: string; password: string; serverUrl?: string; counterNumber?: number; organizationId?: string }
  >({
    mutationFn: (params) => activateWithAccount(params),
    onSuccess: (result) => {
      if (result.success && !result.requiresWorkspaceSelection) {
        queryClient.invalidateQueries({ queryKey: TRIAL_QUERY_KEY });
      }
    },
  });
}

export function useActivateWithGoogle() {
  const queryClient = useQueryClient();
  return useMutation<
    ActivationResult,
    Error,
    { serverUrl?: string; counterNumber?: number; organizationId?: string; googleEmail?: string; idToken?: string } | void
  >({
    mutationFn: (params) => activateWithGoogle(params || undefined),
    onSuccess: (result) => {
      if (result.success && !result.requiresWorkspaceSelection) {
        queryClient.invalidateQueries({ queryKey: TRIAL_QUERY_KEY });
      }
    },
  });
}

export function useCompleteWorkspaceActivation() {
  const queryClient = useQueryClient();
  return useMutation<
    ActivationResult,
    Error,
    { pendingAuth: PendingAuthData; organizationId: string }
  >({
    mutationFn: (params) => completeWorkspaceActivation(params.pendingAuth, params.organizationId),
    onSuccess: (result) => {
      if (result.success && !result.requiresWorkspaceSelection) {
        queryClient.invalidateQueries({ queryKey: TRIAL_QUERY_KEY });
      }
    },
  });
}

/** Backward-compatible hook for existing components */
export function useActivateLicense() {
  const queryClient = useQueryClient();
  return useMutation<boolean, Error, string>({
    mutationFn: async (key: string) => {
      const res = await activateSubscription(key);
      return res.success;
    },
    onSuccess: (activated) => {
      if (activated) {
        queryClient.invalidateQueries({ queryKey: TRIAL_QUERY_KEY });
      }
    },
  });
}

export function useSyncSubscription() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (overrideServerUrl?: string | void) =>
      syncSubscription(typeof overrideServerUrl === 'string' ? overrideServerUrl : undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: TRIAL_QUERY_KEY });
    },
  });
}

export function useUnlinkSubscription() {
  const queryClient = useQueryClient();
  return useMutation<void, Error, 'admin_unlinked' | 'user_manual' | void>({
    mutationFn: (reason) => unlinkSubscription(reason || 'user_manual'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: TRIAL_QUERY_KEY });
    },
  });
}

export function useSimulateTrialExpired() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: simulateTrialExpired,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: TRIAL_QUERY_KEY });
    },
  });
}

export function useResetTrial() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: resetTrialTo10Days,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: TRIAL_QUERY_KEY });
    },
  });
}

export function useVerifyDeviceStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: verifyDeviceWithServer,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: TRIAL_QUERY_KEY });
    },
  });
}
