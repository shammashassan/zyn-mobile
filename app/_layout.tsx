import '../global.css';
import * as React from 'react';
import { useEffect, useCallback } from 'react';
import { LogBox, View, Text, AppState, type AppStateStatus } from 'react-native';
import { configureReanimatedLogger, ReanimatedLogLevel } from 'react-native-reanimated';
import { Stack, router, useRootNavigationState, useSegments } from 'expo-router';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router/react-navigation';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useColorScheme } from 'nativewind';
import { QueryClientProvider } from '@tanstack/react-query';
import * as SplashScreen from 'expo-splash-screen';
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import migrations from '@/db/migrations/migrations';
import { db } from '@/db/client';
import { queryClient } from '@/lib/query-client';
import { ToastHost } from '@/components/shared/toast-host';
import { registerLowStockBackgroundTask } from '@/lib/backgroundTasks';
import { PortalHost } from '@rn-primitives/portal';
import { useTranslation, t } from '@/lib/i18n';
import { useTrialStatus, TRIAL_QUERY_KEY } from '@/hooks/useTrial';
import { syncTrialNotifications } from '@/lib/notifications';
import { useUiStore } from '@/stores/uiStore';
import { isDeviceRegistered, verifyDeviceWithServer } from '@/services/subscription.service';
import '@/stores/themeStore';

LogBox.ignoreLogs([
  '`new NativeEventEmitter()` was called with a non-null argument without the required `addListener` method',
  '`new NativeEventEmitter()` was called with a non-null argument without the required `removeListeners` method',
  "Can't perform a React state update on a component that hasn't mounted yet",
]);

try {
  configureReanimatedLogger({
    level: ReanimatedLogLevel.warn,
    strict: false,
  });
} catch (e) {
  // Ignore if not available
}

SplashScreen.preventAutoHideAsync().catch(() => {});

function MigrationGate({ children }: { children: React.ReactNode }) {
  const { success, error } = useMigrations(db, migrations);
  const { t } = useTranslation();

  const onLayout = useCallback(() => {
    if (success || error) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [success, error]);

  useEffect(() => {
    onLayout();
  }, [onLayout]);

  if (error) {
    return (
      <View className="flex-1 items-center justify-center bg-background p-6">
        <Text className="text-danger text-center font-semibold">
          {t('common.error')}: {error.message}
        </Text>
      </View>
    );
  }

  if (!success) {
    return <View className="flex-1 bg-background" />;
  }

  return <>{children}</>;
}

/**
 * Monitors app startup and foreground resume transitions to re-verify hardware device authorization
 * with the cloud dashboard. Automatically unlinks disconnected devices and informs the user.
 */
function DeviceLifecycleGate() {
  const lastCheckRef = React.useRef<number>(0);

  const checkDeviceAuthorization = useCallback(async () => {
    const now = Date.now();
    // Throttle checks to once every 5 seconds
    if (now - lastCheckRef.current < 5000) return;
    lastCheckRef.current = now;

    try {
      const isRegistered = await isDeviceRegistered();
      if (!isRegistered) return;

      const result = await verifyDeviceWithServer();
      if (!result.isAuthorized) {
        queryClient.invalidateQueries({ queryKey: TRIAL_QUERY_KEY });

        if (result.status === 'UNREGISTERED' || result.status === 'REVOKED') {
          useUiStore.getState().showToast(t('trial.deviceDisconnectedToast'), 'error');
          router.replace('/device-unlinked');
        } else if (result.status === 'BLOCKED') {
          useUiStore.getState().showToast(t('trial.deviceBlockedToast'), 'error');
          router.replace('/device-blocked');
        } else if (result.status === 'SUSPENDED') {
          useUiStore.getState().showToast(t('trial.subscriptionSuspendedToast'), 'error');
          router.replace('/subscription-lapsed');
        }
      } else {
        queryClient.invalidateQueries({ queryKey: ['settings'] });
      }
    } catch {
      // Offline fallback: silent failure
    }
  }, []);

  useEffect(() => {
    // Initial check on app cold start
    checkDeviceAuthorization();

    // Check on foreground resume
    let appState = AppState.currentState;
    const subscription = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      const wasBackground = appState === 'background';
      const isActive = nextState === 'active';
      if (wasBackground && isActive) {
        checkDeviceAuthorization();
      }
      appState = nextState;
    });

    return () => subscription.remove();
  }, [checkDeviceAuthorization]);

  return null;
}

/**
 * Monitors trial and cloud subscription status and redirects to dedicated screens:
 * - /device-blocked for blocked hardware
 * - /device-unlinked for terminals unlinked by admin
 * - /subscription-lapsed for expired subscription past 3-day grace period
 * - /trial-expired for 10-day local offline evaluation trial
 * Enforces lock across all routes and tabs unless activated or on an allowed licensing screen.
 * Does NOT redirect while the biometric/PIN lock screen is active.
 */
function LicensingGate() {
  const { data: trial } = useTrialStatus();
  const rootNavigationState = useRootNavigationState();
  const segments = useSegments();

  useEffect(() => {
    if (trial) {
      syncTrialNotifications(trial);
    }
  }, [trial]);

  useEffect(() => {
    if (!rootNavigationState?.key || !trial) return;

    const currentRoute = segments[0] as string | undefined;

    // Allow onboarding screen and dedicated licensing screens
    const allowedScreens = [
      'onboarding',
      'trial-expired',
      'device-unlinked',
      'subscription-lapsed',
      'device-blocked',
    ];
    if (currentRoute && allowedScreens.includes(currentRoute)) return;

    // 1. Hardware Blocked
    if (trial.isBlocked) {
      router.replace('/device-blocked');
      return;
    }

    // 2. Hardware Unlinked / Revoked
    if (trial.isRevoked || trial.status === 'UNREGISTERED') {
      router.replace('/device-unlinked');
      return;
    }

    // 3. Subscription Expired past Grace Period or Suspended
    if (trial.isSubscription) {
      const isLapsed =
        trial.isSuspended ||
        trial.isPastGracePeriod ||
        (trial.isExpired && !trial.isInGracePeriod);

      if (isLapsed) {
        router.replace('/subscription-lapsed');
        return;
      }
      // Note: If trial.isInGracePeriod is true, trial.isActivated is true, so cashier continues billing!
      return;
    }

    // 4. 10-Day Local Trial Expired
    if (!trial.isSubscription && trial.isTrialExpired) {
      router.replace('/trial-expired');
      return;
    }
  }, [trial, rootNavigationState?.key, segments]);

  return null;
}

const navDarkTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: 'hsl(240, 10%, 3.9%)',
    card: 'hsl(240, 10%, 6.5%)',
    border: 'hsl(240, 3.7%, 15.5%)',
    text: 'hsl(0, 0%, 98%)',
    primary: 'hsl(158, 76%, 44%)',
  },
};

const navLightTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: 'hsl(0, 0%, 98%)',
    card: 'hsl(0, 0%, 100%)',
    border: 'hsl(240, 5.9%, 90%)',
    text: 'hsl(240, 10%, 4%)',
    primary: 'hsl(158, 84%, 36%)',
  },
};

export default function RootLayout() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';

  useEffect(() => {
    registerLowStockBackgroundTask();
  }, []);

  const navTheme = isDark ? navDarkTheme : navLightTheme;

  return (
    <GestureHandlerRootView className="flex-1 bg-background">
      <SafeAreaProvider className="flex-1 bg-background">
        <MigrationGate>
          <QueryClientProvider client={queryClient}>
            <ThemeProvider value={navTheme}>
              <StatusBar style={isDark ? 'light' : 'dark'} />
              <DeviceLifecycleGate />
              <LicensingGate />
              <ToastHost />
              <Stack
                screenOptions={{
                  headerShown: false,
                  contentStyle: { backgroundColor: 'transparent' },
                }}
              >
                <Stack.Screen name="index" />
                <Stack.Screen name="onboarding" />
                <Stack.Screen name="(tabs)" />
                <Stack.Screen name="settings" options={{ headerShown: false, presentation: 'card' }} />
                <Stack.Screen name="trial-expired" options={{ gestureEnabled: false, animation: 'fade' }} />
                <Stack.Screen name="device-unlinked" options={{ gestureEnabled: false, animation: 'fade' }} />
                <Stack.Screen name="subscription-lapsed" options={{ gestureEnabled: false, animation: 'fade' }} />
                <Stack.Screen name="device-blocked" options={{ gestureEnabled: false, animation: 'fade' }} />
              </Stack>
              <PortalHost />
            </ThemeProvider>
          </QueryClientProvider>
        </MigrationGate>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
