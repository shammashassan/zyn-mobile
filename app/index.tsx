import { Redirect } from 'expo-router';
import { View, ActivityIndicator } from 'react-native';
import { useOnboardingComplete } from '@/hooks/useSettings';
import { useAppLockStore } from '@/stores/appLockStore';
import { useTrialStatus } from '@/hooks/useTrial';

export default function Index() {
  const { data: onboardingComplete, isLoading: onboardingLoading } = useOnboardingComplete();
  const { data: trial, isLoading: trialLoading } = useTrialStatus();
  const isLocked = useAppLockStore((s) => s.isLocked);

  if (onboardingLoading || trialLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator />
      </View>
    );
  }

  if (!onboardingComplete) {
    return <Redirect href="/onboarding/step-1" />;
  }

  if (trial?.isExpired) {
    return <Redirect href="/trial-expired" />;
  }

  if (isLocked) {
    return <Redirect href="/lock" />;
  }

  return <Redirect href="/(tabs)" />;
}
