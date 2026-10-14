import * as React from 'react';
import { useState, useEffect } from 'react';
import {
  View,
  Pressable,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withDelay,
  withTiming,
  withSequence,
  withRepeat,
} from 'react-native-reanimated';
import {
  ShieldAlert,
  Smartphone,
  Copy,
  RefreshCw,
  Lock,
} from 'lucide-react-native';
import * as Clipboard from 'expo-clipboard';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Card } from '@/components/ui/card';
import { useTrialStatus } from '@/hooks/useTrial';
import { verifyDeviceWithServer } from '@/services/subscription.service';
import { useUiStore } from '@/stores/uiStore';
import { useTranslation } from '@/lib/i18n';
import { router } from 'expo-router';

// ─────────────────────────────────────────────────────────
// Animated Blocked Glow Icon
// ─────────────────────────────────────────────────────────

function BlockedGlowIcon() {
  const scale = useSharedValue(0);
  const glow = useSharedValue(0.7);

  useEffect(() => {
    scale.value = withDelay(150, withSpring(1, { damping: 18, stiffness: 160 }));
    glow.value = withRepeat(
      withSequence(withTiming(1, { duration: 1600 }), withTiming(0.4, { duration: 1600 })),
      -1,
      false
    );
  }, []);

  const iconStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const glowStyle = useAnimatedStyle(() => ({ opacity: glow.value }));

  return (
    <View className="items-center justify-center mb-6">
      <Animated.View style={glowStyle} className="absolute w-28 h-28 rounded-full bg-destructive/25" />
      <Animated.View
        style={iconStyle}
        className="w-20 h-20 rounded-full border-2 border-destructive/50 bg-destructive/20 items-center justify-center"
      >
        <Icon as={ShieldAlert} size={38} className="text-destructive" />
      </Animated.View>
    </View>
  );
}

// ─────────────────────────────────────────────────────────
// Dedicated Device Blocked Screen
// ─────────────────────────────────────────────────────────

export default function DeviceBlockedScreen() {
  const [checking, setChecking] = useState(false);
  const { data: trial, refetch } = useTrialStatus();
  const showToast = useUiStore((s) => s.showToast);
  const { t } = useTranslation();

  const fadeIn = useSharedValue(0);
  const slideY = useSharedValue(30);

  const deviceId = trial?.deviceId ?? 'LOADING';

  useEffect(() => {
    fadeIn.value = withDelay(80, withTiming(1, { duration: 400 }));
    slideY.value = withDelay(100, withTiming(0, { duration: 420 }));
  }, []);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: fadeIn.value,
    transform: [{ translateY: slideY.value }],
  }));

  async function handleCopyDeviceId() {
    try {
      await Clipboard.setStringAsync(deviceId);
      showToast(t('trial.copiedToClipboard'), 'success');
    } catch {
      showToast(t('trial.copiedToClipboard'), 'success');
    }
  }

  async function handleCheckAuthorization() {
    setChecking(true);
    try {
      const result = await verifyDeviceWithServer();
      await refetch();

      if (result.isAuthorized && result.status !== 'BLOCKED') {
        showToast(t('trial.unblockedSuccess'), 'success');
        router.replace('/(tabs)');
      } else {
        showToast(t('trial.stillBlockedNotice'), 'error');
      }
    } catch {
      showToast(t('trial.stillBlockedNotice'), 'error');
    } finally {
      setChecking(false);
    }
  }

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: 24,
          paddingTop: 56,
          paddingBottom: 40,
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <Animated.View style={[containerStyle, { width: '100%', alignItems: 'center' }]}>
          <BlockedGlowIcon />

          {/* Header */}
          <Text className="text-3xl font-black text-foreground text-center mb-2">
            {t('trial.terminalBlockedTitle')}
          </Text>
          <Text className="text-sm text-muted-foreground text-center mb-6 leading-relaxed max-w-sm">
            {t('trial.terminalBlockedSub')}
          </Text>

          {/* Hardware ID Card with Copy */}
          <Card className="w-full p-4 rounded-card border border-destructive/30 bg-destructive/5 shadow-sm mb-4 items-center">
            <View className="flex-row items-center gap-2 mb-1">
              <Icon as={Smartphone} size={16} className="text-destructive" />
              <Text className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                {t('trial.hardwareDeviceId')}
              </Text>
            </View>
            <Text className="text-2xl font-black text-destructive font-mono tracking-widest my-1 text-center">
              {deviceId}
            </Text>
            <Pressable
              onPress={handleCopyDeviceId}
              className="flex-row items-center gap-1.5 mt-1.5 px-3 py-1 rounded-full bg-destructive/10 active:opacity-70"
            >
              <Icon as={Copy} size={12} className="text-destructive" />
              <Text className="text-xs font-semibold text-destructive">
                {t('trial.copyHardwareId')}
              </Text>
            </Pressable>
          </Card>

          {/* Security Notice Card */}
          <View className="w-full p-4 rounded-2xl bg-card border border-border mb-6">
            <View className="flex-row items-center gap-2 mb-2">
              <Icon as={Lock} size={16} className="text-destructive" />
              <Text className="text-xs font-bold text-foreground uppercase tracking-wider">
                {t('settings.groupTerminalSecurity')}
              </Text>
            </View>
            <Text className="text-xs text-muted-foreground leading-relaxed">
              {t('trial.terminalBlockedNotice')}
            </Text>
          </View>

          {/* Check Status Button */}
          <Button
            onPress={handleCheckAuthorization}
            disabled={checking}
            variant="outline"
            className="w-full h-12 rounded-2xl border-border bg-card flex-row items-center justify-center gap-2"
          >
            {checking ? (
              <ActivityIndicator size="small" />
            ) : (
              <Icon as={RefreshCw} size={16} className="text-foreground" />
            )}
            <Text className="text-xs font-bold text-foreground">
              {t('trial.checkAuthorizationStatus')}
            </Text>
          </Button>
        </Animated.View>
      </ScrollView>
    </View>
  );
}
