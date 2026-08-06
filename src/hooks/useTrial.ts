import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getTrialStatus,
  activateWithKey,
  simulateTrialExpired,
  resetTrialTo10Days,
  type TrialStatus,
} from '@/services/trial.service';

export const TRIAL_QUERY_KEY = ['trial', 'status'];

export function useTrialStatus() {
  return useQuery<TrialStatus>({
    queryKey: TRIAL_QUERY_KEY,
    queryFn: getTrialStatus,
    // Re-check every 5 minutes while the app is open so the gate reacts
    // shortly after the trial window closes without requiring a restart.
    refetchInterval: 5 * 60 * 1000,
    staleTime: 60 * 1000,
  });
}

export function useActivateLicense() {
  const queryClient = useQueryClient();
  return useMutation<boolean, Error, string>({
    mutationFn: (key: string) => activateWithKey(key),
    onSuccess: (activated) => {
      if (activated) {
        queryClient.invalidateQueries({ queryKey: TRIAL_QUERY_KEY });
      }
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
