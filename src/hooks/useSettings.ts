import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as settingsRepo from '@/repositories/settings.repo';

export function useSettings() {
  return useQuery({
    queryKey: ['settings'],
    queryFn: () => settingsRepo.getAllSettings(),
  });
}

export function useOnboardingComplete() {
  return useQuery({
    queryKey: ['settings', 'onboarding-complete'],
    queryFn: () => settingsRepo.isOnboardingComplete(),
  });
}

export function useUpdateSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (entries: settingsRepo.SettingsMap) => settingsRepo.setSettings(entries),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings'] });
    },
  });
}
