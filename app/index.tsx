import { Redirect } from 'expo-router';
import { View, ActivityIndicator } from 'react-native';
import { useOnboardingComplete } from '@/hooks/useSettings';
import { useAppLockStore } from '@/stores/appLockStore';

export default function Index() {
  const { data: onboardingComplete, isLoading } = useOnboardingComplete();
  const isLocked = useAppLockStore((s) => s.isLocked);

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-background dark:bg-background-dark">
        <ActivityIndicator />
      </View>
    );
  }

  if (!onboardingComplete) {
    return <Redirect href="/onboarding/step-1" />;
  }

  if (isLocked) {
    return <Redirect href="/lock" />;
  }

  return <Redirect href="/(tabs)" />;
}
