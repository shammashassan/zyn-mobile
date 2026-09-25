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
import { useAppLockStore } from '@/stores/appLockStore';
import { useRoleStore } from '@/stores/roleStore';
import { hasPinSet } from '@/services/auth.service';
import { ToastHost } from '@/components/shared/toast-host';
import { registerLowStockBackgroundTask } from '@/lib/backgroundTasks';
import { PortalHost } from '@rn-primitives/portal';
import { useTranslation } from '@/lib/i18n';
import { useTrialStatus } from '@/hooks/useTrial';
import { syncTrialNotifications } from '@/lib/notifications';
import '@/stores/themeStore';

LogBox.ignoreLogs([
  '`new NativeEventEmitter()` was called with a non-null argument without the required `addListener` method',
  '`new NativeEventEmitter()` was called with a non-null argument without the required `removeListeners` method',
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
 * Watches app foreground/background transitions and redirects to /lock when
 * the configured grace period has elapsed (PRD §6 Lock Flow). Runs above
 * the Stack so it applies regardless of which screen is on top.
 */
function AppLockGate() {
  const enabled = useAppLockStore((s) => s.enabled);
  const lock = useAppLockStore((s) => s.lock);
  const isLocked = useAppLockStore((s) => s.isLocked);
  const onAppBackgrounded = useAppLockStore((s) => s.onAppBackgrounded);
  const checkShouldLock = useAppLockStore((s) => s.checkShouldLock);
  const isCashierMode = useRoleStore((s) => s.isCashierMode);
  const rootNavigationState = useRootNavigationState();

  useEffect(() => {
    let appState = AppState.currentState;
    const subscription = AppState.addEventListener('change', async (next: AppStateStatus) => {
      const wasActive = appState === 'active';
      const wasBackground = appState === 'background';
      const isActive = next === 'active';
      const isBackground = next === 'background';

      // Only record the backgrounded timestamp on a REAL background transition
      // (not on 'inactive', which fires for permission dialogs, Bluetooth modals,
      //  notification shade pulls, etc. — the app is still fully in foreground).
      if (wasActive && isBackground) {
        onAppBackgrounded();
      }

      // Only trigger the lock check when coming back from a TRUE background.
      // In Cashier Mode, keep the terminal open so cashiers can bill customers seamlessly.
      if (wasBackground && isActive) {
        if (enabled && !isCashierMode) {
          const pinSet = await hasPinSet();
          if (pinSet && checkShouldLock()) {
            lock();
          }
        }
      }

      appState = next;
    });
    return () => subscription.remove();
  }, [enabled, lock, onAppBackgrounded, checkShouldLock, isCashierMode]);

  useEffect(() => {
    if (isLocked && rootNavigationState?.key) {
      router.replace('/lock');
    }
  }, [isLocked, rootNavigationState?.key]);

  return null;
}

/**
 * Monitors trial status and redirects to /trial-expired when the trial lapses.
 * Enforces lock across all routes and tabs unless activated or on trial-expired screen.
 * Does NOT redirect while the biometric/PIN lock screen is active.
 */
function TrialGate() {
  const { data: trial } = useTrialStatus();
  const rootNavigationState = useRootNavigationState();
  const segments = useSegments();
  const isLocked = useAppLockStore((s) => s.isLocked);

  useEffect(() => {
    if (trial) {
      syncTrialNotifications(trial);
    }
  }, [trial]);

  useEffect(() => {
    if (!rootNavigationState?.key || !trial) return;

    // Don't redirect while the app lock / biometric screen is showing
    if (isLocked) return;

    const currentRoute = segments[0] as string | undefined;

    // Allow onboarding screen and trial-expired screen
    if (currentRoute === 'trial-expired' || currentRoute === 'onboarding') return;

    if (trial.isExpired && !trial.isActivated) {
      router.replace('/trial-expired');
    }
  }, [trial, rootNavigationState?.key, segments, isLocked]);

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
              <AppLockGate />
              <TrialGate />
              <ToastHost />
              <Stack
                screenOptions={{
                  headerShown: false,
                  contentStyle: { backgroundColor: 'transparent' },
                }}
              >
                <Stack.Screen name="index" />
                <Stack.Screen name="onboarding" />
                <Stack.Screen name="lock" options={{ gestureEnabled: false, animation: 'fade' }} />
                <Stack.Screen name="(tabs)" />
                <Stack.Screen name="settings" options={{ headerShown: false, presentation: 'card' }} />
                <Stack.Screen name="trial-expired" options={{ gestureEnabled: false, animation: 'fade' }} />
              </Stack>
              <PortalHost />
            </ThemeProvider>
          </QueryClientProvider>
        </MigrationGate>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
