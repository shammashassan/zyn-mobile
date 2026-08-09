import * as React from 'react';
import { useState, useEffect, useCallback, useRef } from 'react';
import { View, Pressable, StyleSheet, Platform, Image, AppState } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  withSequence,
  withSpring,
} from 'react-native-reanimated';
import { Fingerprint, Delete, Store, AlertCircle, Clock } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Icon } from '@/components/ui/icon';
import { verifyPin, attemptBiometric, isBiometricAvailable } from '@/services/auth.service';
import { useAppLockStore } from '@/stores/appLockStore';
import { useSettings } from '@/hooks/useSettings';
import { useTranslation } from '@/lib/i18n';
import { cn } from '@/lib/utils';

const MAX_ATTEMPTS = 5;
const COOLDOWN_SECONDS = 30;

function triggerHaptic(type: 'light' | 'medium' | 'success' | 'error') {
  try {
    if (Platform.OS === 'web') return;
    if (type === 'light') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } else if (type === 'medium') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } else if (type === 'success') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else if (type === 'error') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  } catch {
    // Ignore haptic errors on unsupported devices
  }
}

interface PinDotProps {
  filled: boolean;
  isError: boolean;
  isSuccess: boolean;
  index: number;
  style?: any;
}

function PinDot({ filled, isError, isSuccess, index, style }: PinDotProps) {
  return (
    <View
      style={style}
      className={cn( 'w-4 h-4 rounded-full border-2 transition-all', isSuccess ? 'bg-primary border-primary' : isError ? 'bg-destructive border-destructive' : filled ? 'bg-primary border-primary' : 'bg-muted border-border' )}
    />
  );
}

interface KeypadButtonProps {
  children: React.ReactNode;
  onPress: () => void;
  disabled?: boolean;
  variant?: 'default' | 'accent' | 'destructive' | 'ghost';
  accessibilityLabel?: string;
  style?: any;
}

function KeypadButton({
  children,
  onPress,
  disabled,
  variant = 'default',
  accessibilityLabel,
  style,
}: KeypadButtonProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    // eslint-disable-next-line
    scale.value = withSpring(0.91, { damping: 14, stiffness: 350 });
  };

  const handlePressOut = () => {
    // eslint-disable-next-line
    scale.value = withSpring(1, { damping: 14, stiffness: 350 });
  };

  return (
    <Animated.View style={[animatedStyle, style]}>
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        className={cn( 'w-16 h-16 rounded-full items-center justify-center border shadow-sm', variant === 'accent' ? 'bg-primary/10 border-primary/30' : variant === 'destructive' || variant === 'ghost' ? 'bg-transparent border-transparent' : 'bg-card border-border', disabled ? 'opacity-40' : 'active:opacity-80' )}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}

export default function LockScreen() {
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [cooldownUntil, setCooldownUntil] = useState<number | null>(null);
  const [cooldownRemaining, setCooldownRemaining] = useState(0);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [isError, setIsError] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const biometricTried = useRef(false);
  const { t } = useTranslation();

  const unlock = useAppLockStore((s) => s.unlock);
  const biometricEnabled = useAppLockStore((s) => s.biometricEnabled);
  const { data: settings } = useSettings();
  const businessName = settings?.business_name || 'Zyn Mobile';

  const shakeX = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shakeX.value }] }));

  const triggerShake = useCallback(() => {
    // eslint-disable-next-line
    shakeX.value = withSequence(
      withTiming(-12, { duration: 40 }),
      withTiming(12, { duration: 40 }),
      withTiming(-10, { duration: 40 }),
      withTiming(10, { duration: 40 }),
      withTiming(-5, { duration: 40 }),
      withTiming(5, { duration: 40 }),
      withTiming(0, { duration: 40 }),
    );
  }, [shakeX]);

  const succeed = useCallback(() => {
    setIsSuccess(true);
    triggerHaptic('success');
    setTimeout(() => {
      unlock();
      router.replace('/(tabs)');
    }, 250);
  }, [unlock]);

  const tryBiometric = useCallback(async () => {
    const available = await isBiometricAvailable();
    setBiometricAvailable(available);
    if (available && biometricEnabled) {
      const success = await attemptBiometric();
      if (success) succeed();
    }
  }, [biometricEnabled, succeed]);

  useEffect(() => {
    if (!biometricEnabled) return;

    let appState = AppState.currentState;
    
    if (appState === 'active' && !biometricTried.current) {
      biometricTried.current = true;
      tryBiometric();
    }

    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        if (!biometricTried.current || appState.match(/background/)) {
          biometricTried.current = true;
          tryBiometric();
        }
      }
      appState = nextState;
    });

    return () => subscription.remove();
  }, [biometricEnabled, tryBiometric]);

  useEffect(() => {
    if (!cooldownUntil) return;
    const interval = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((cooldownUntil - Date.now()) / 1000));
      setCooldownRemaining(remaining);
      if (remaining <= 0) {
        setCooldownUntil(null);
        setAttempts(0);
        setError(null);
        clearInterval(interval);
      }
    }, 250);
    return () => clearInterval(interval);
  }, [cooldownUntil]);

  async function submitPin(value: string) {
    if (cooldownUntil || isSuccess) return;
    const success = await verifyPin(value);
    if (success) {
      succeed();
      return;
    }
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    setPin('');
    setIsError(true);
    triggerHaptic('error');
    triggerShake();
    setTimeout(() => setIsError(false), 800);

    if (nextAttempts >= MAX_ATTEMPTS) {
      setError(t('security.tooManyAttempts', { seconds: COOLDOWN_SECONDS }));
      // eslint-disable-next-line
      const nowTime = Date.now();
      setCooldownUntil(nowTime + COOLDOWN_SECONDS * 1000);
    } else {
      setError(t('security.incorrectPin'));
    }
  }

  function press(digit: string) {
    if (cooldownUntil || isSuccess) return;
    const next = (pin + digit).slice(0, 4);
    setPin(next);
    setError(null);
    if (next.length === 4) {
      submitPin(next);
    }
  }

  function backspace() {
    if (cooldownUntil || isSuccess) return;
    setPin((p) => p.slice(0, -1));
    setError(null);
  }

  const handleBiometricPress = () => {
    tryBiometric();
  };

  return (
    <Screen className="bg-background">
      {/* Ambient Blur Lighting Spheres */}
      <View className="absolute top-10 -left-16 h-64 w-64 rounded-full bg-primary/20 blur-3xl opacity-60" />
      <View className="absolute bottom-16 -right-16 h-64 w-64 rounded-full bg-primary/10 blur-3xl opacity-50" />

      <View className="flex-1 items-center justify-center px-6 py-10">
        {/* Logo Container & Glowing Ambient Halo */}
        <View className="relative items-center justify-center mb-5">
          <View className="absolute h-24 w-24 rounded-full bg-primary/25 blur-xl" />
          <View
            className="items-center justify-center rounded-2xl bg-primary/10 border border-primary/30 shadow-lg overflow-hidden"
            style={{ width: 80, height: 80, borderRadius: 24 }}
          >
            {settings?.logo_path ? (
              <Image source={{ uri: settings.logo_path }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
            ) : (
              <Icon as={Store} size={38} className="text-primary" />
            )}
          </View>
        </View>

        {/* Business Name & Subtitle */}
        <View className="items-center mb-8">
          <Text className="text-3xl font-black tracking-tight text-foreground text-center mb-1.5">
            {businessName}
          </Text>
          <Text className="text-xs font-semibold tracking-wider uppercase text-muted-foreground text-center">
            {t('security.enterPinToUnlock')}
          </Text>
        </View>

        {/* Animated PIN Dots */}
        <Animated.View
          style={[shakeStyle, { marginBottom: 48 }]}
          className="flex-row items-center justify-center"
        >
          {[0, 1, 2, 3].map((i) => (
            <PinDot
              key={i}
              index={i}
              filled={i < pin.length}
              isError={isError}
              isSuccess={isSuccess}
              style={{ marginHorizontal: 12 }}
            />
          ))}
        </Animated.View>

        {/* Animated Status Pill */}
        {(error || cooldownUntil) && (
          <View
            className="mb-6 flex-row items-center gap-2 rounded-full px-4 py-2 bg-destructive/10 border border-destructive/30 shadow-sm"
          >
            {cooldownUntil ? (
              <>
                <Icon as={Clock} size={15} className="text-warning" />
                <Text className="text-xs font-semibold text-warning">
                  {t('security.secondsRemaining', { seconds: cooldownRemaining })}
                </Text>
              </>
            ) : (
              <>
                <Icon as={AlertCircle} size={15} className="text-destructive" />
                <Text className="text-xs font-semibold text-destructive">
                  {error}
                </Text>
              </>
            )}
          </View>
        )}

        {/* Keypad Matrix (3x4 Grid) */}
        <View className="items-center justify-center mt-6">
          {/* Row 1 */}
          <View className="flex-row justify-center" style={{ marginBottom: 20 }}>
            {['1', '2', '3'].map((d) => (
              <KeypadButton
                key={d}
                onPress={() => press(d)}
                disabled={!!cooldownUntil || isSuccess}
                accessibilityLabel={`Digit ${d}`}
                style={{ marginHorizontal: 12 }}
              >
                <Text className="text-2xl font-bold text-foreground">{d}</Text>
              </KeypadButton>
            ))}
          </View>

          {/* Row 2 */}
          <View className="flex-row justify-center" style={{ marginBottom: 20 }}>
            {['4', '5', '6'].map((d) => (
              <KeypadButton
                key={d}
                onPress={() => press(d)}
                disabled={!!cooldownUntil || isSuccess}
                accessibilityLabel={`Digit ${d}`}
                style={{ marginHorizontal: 12 }}
              >
                <Text className="text-2xl font-bold text-foreground">{d}</Text>
              </KeypadButton>
            ))}
          </View>

          {/* Row 3 */}
          <View className="flex-row justify-center" style={{ marginBottom: 20 }}>
            {['7', '8', '9'].map((d) => (
              <KeypadButton
                key={d}
                onPress={() => press(d)}
                disabled={!!cooldownUntil || isSuccess}
                accessibilityLabel={`Digit ${d}`}
                style={{ marginHorizontal: 12 }}
              >
                <Text className="text-2xl font-bold text-foreground">{d}</Text>
              </KeypadButton>
            ))}
          </View>

          {/* Row 4 */}
          <View className="flex-row justify-center">
            {biometricAvailable && biometricEnabled ? (
              <KeypadButton
                onPress={handleBiometricPress}
                variant="accent"
                accessibilityLabel="Biometric Authentication"
                style={{ marginHorizontal: 12 }}
              >
                <Icon as={Fingerprint} size={26} className="text-primary" />
              </KeypadButton>
            ) : (
              <View style={{ width: 64, height: 64, marginHorizontal: 12 }} />
            )}

            <KeypadButton
              onPress={() => press('0')}
              disabled={!!cooldownUntil || isSuccess}
              accessibilityLabel="Digit 0"
              style={{ marginHorizontal: 12 }}
            >
              <Text className="text-2xl font-bold text-foreground">0</Text>
            </KeypadButton>

            <KeypadButton
              onPress={backspace}
              disabled={!!cooldownUntil || isSuccess || pin.length === 0}
              variant="destructive"
              accessibilityLabel="Delete Last Digit"
              style={{ marginHorizontal: 12 }}
            >
              <Icon as={Delete} size={22} className="text-muted-foreground" />
            </KeypadButton>
          </View>
        </View>
      </View>

      <View
        style={{ position: 'absolute', bottom: 24, left: 0, right: 0, alignItems: 'center', opacity: 0.3 }}
        pointerEvents="none"
      >
        <Text className="text-[10px] font-semibold text-muted-foreground tracking-widest uppercase text-center">
          Powered by Zyn Mobile
        </Text>
      </View>
    </Screen>
  );
}
