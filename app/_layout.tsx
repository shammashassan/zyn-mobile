import '../global.css';
import * as React from 'react';
import { useEffect, useCallback } from 'react';
import { Stack, router, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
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
import '@/stores/themeStore';

SplashScreen.preventAutoHideAsync().catch(() => {});

function MigrationGate({ children }: { children: React.ReactNode }) {
  const { success, error } = useMigrations(db, migrations);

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
          Database setup failed: {error.message}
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
  const segments = useSegments();
  const enabled = useAppLockStore((s) => s.enabled);
  const lock = useAppLockStore((s) => s.lock);
  const isLocked = useAppLockStore((s) => s.isLocked);
  const onAppBackgrounded = useAppLockStore((s) => s.onAppBackgrounded);
  const checkShouldLock = useAppLockStore((s) => s.checkShouldLock);

  useEffect(() => {
    let appState = AppState.currentState;
    const subscription = AppState.addEventListener('change', async (next: AppStateStatus) => {
      if (appState.match(/active/) && next.match(/inactive|background/)) {
        onAppBackgrounded();
      } else if (appState.match(/inactive|background/) && next === 'active') {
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
    const onLockScreen = segments[0] === 'lock';
    const onOnboarding = segments[0] === 'onboarding';
    if (isLocked && !onLockScreen && !onOnboarding) {
      router.replace('/lock');
    }
  }, [isLocked, segments]);

  return null;
}

import { ThemeProvider, DarkTheme, DefaultTheme } from '@react-navigation/native';
import { useColorScheme } from 'nativewind';

const customDarkTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: '#0b0f19',
    card: '#131927',
    border: '#1e293b',
    text: '#f8fafc',
  },
};

const customLightTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: '#f8fafc',
    card: '#ffffff',
    border: '#e2e8f0',
    text: '#0f172a',
  },
};

export default function RootLayout() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';

  useEffect(() => {
    registerLowStockBackgroundTask();
  }, []);

  const navTheme = isDark ? customDarkTheme : customLightTheme;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: isDark ? '#0b0f19' : '#f8fafc' }}>
      <SafeAreaProvider style={{ flex: 1, backgroundColor: isDark ? '#0b0f19' : '#f8fafc' }}>
        <MigrationGate>
          <QueryClientProvider client={queryClient}>
            <ThemeProvider value={navTheme}>
              <StatusBar style={isDark ? 'light' : 'dark'} />
              <AppLockGate />
              <ToastHost />
              <Stack
                screenOptions={{
                  headerShown: false,
                  contentStyle: { backgroundColor: isDark ? '#0b0f19' : '#f8fafc' },
                }}
              >
                <Stack.Screen name="index" />
                <Stack.Screen name="onboarding" />
                <Stack.Screen name="lock" options={{ gestureEnabled: false, animation: 'fade' }} />
                <Stack.Screen name="(tabs)" />
                <Stack.Screen name="settings" options={{ headerShown: false, presentation: 'card' }} />
              </Stack>
            </ThemeProvider>
          </QueryClientProvider>
        </MigrationGate>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
