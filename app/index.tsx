import { Redirect } from 'expo-router';
import { View, ActivityIndicator } from 'react-native';
import { useOnboardingComplete } from '@/hooks/useSettings';
import { useTrialStatus } from '@/hooks/useTrial';

export default function Index() {
  const { data: onboardingComplete, isLoading: onboardingLoading } = useOnboardingComplete();
  const { data: trial, isLoading: trialLoading } = useTrialStatus();

  if (onboardingLoading || trialLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator />
      </View>
    );
  }

  if (!onboardingComplete) {
    return <Redirect href="/onboarding" />;
  }

  // 1. Hardware Blocked
  if (trial?.isBlocked) {
    return <Redirect href="/device-blocked" />;
  }

  // 2. Hardware Unlinked / Revoked
  if (trial?.isRevoked || trial?.status === 'UNREGISTERED') {
    return <Redirect href="/device-unlinked" />;
  }

  // 3. Cloud Subscription Expired (Past Grace Period) or Suspended
  if (trial?.isSubscription) {
    const isLapsed =
      trial.isSuspended ||
      trial.isPastGracePeriod ||
      (trial.isExpired && !trial.isInGracePeriod);

    if (isLapsed) {
      return <Redirect href="/subscription-lapsed" />;
    }
  }

  // 4. 10-Day Local Trial Expired
  if (!trial?.isSubscription && trial?.isTrialExpired) {
    return <Redirect href="/trial-expired" />;
  }

  return <Redirect href="/(tabs)" />;
}
