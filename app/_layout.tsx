import '../global.css';
import * as React from 'react';
import { useEffect, useCallback } from 'react';
import { Stack, router, useRootNavigationState } from 'expo-router';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router/react-navigation';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useColorScheme } from 'nativewind';
import { QueryClientProvider } from '@tanstack/react-query';
import { View, Text, AppState, type AppStateStatus } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import migrations from '@/db/migrations/migrations';
import { db } from '@/db/client';
import { queryClient } from '@/lib/query-client';
import { useAppLockStore } from '@/stores/appLockStore';
import { hasPinSet } from '@/services/auth.service';
import { ToastHost } from '@/components/shared/toast-host';
import { registerLowStockBackgroundTask } from '@/lib/backgroundTasks';
import { PortalHost } from '@rn-primitives/portal';
import { useTranslation } from '@/lib/i18n';
import '@/stores/themeStore';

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
      // Ignore inactive→active cycles that never went through 'background'.
      if (wasBackground && isActive) {
        if (enabled) {
          const pinSet = await hasPinSet();
          if (pinSet && checkShouldLock()) {
            lock();
          }
        }
      }

      appState = next;
    });
    return () => subscription.remove();
  }, [enabled, lock, onAppBackgrounded, checkShouldLock]);

  useEffect(() => {
    if (isLocked && rootNavigationState?.key) {
      router.replace('/lock');
    }
  }, [isLocked, rootNavigationState?.key]);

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
              </Stack>
              <PortalHost />
            </ThemeProvider>
          </QueryClientProvider>
        </MigrationGate>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
