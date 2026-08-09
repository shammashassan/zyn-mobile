import * as React from 'react';
import { useState, useEffect } from 'react';
import { View, Pressable, Platform } from 'react-native';
import { router } from 'expo-router';
import { X, Delete, Lock, ShieldCheck } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Icon } from '@/components/ui/icon';
import { setPin } from '@/services/auth.service';
import { useAppLockStore } from '@/stores/appLockStore';
import { PageHeader } from '@/components/shared/page-header';
import { useTranslation } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  withSpring,
  withSequence,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';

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
    // Ignore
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
        className={cn( 'w-16 h-16 rounded-full items-center justify-center border shadow-sm', variant === 'destructive' || variant === 'ghost' ? 'bg-transparent border-transparent' : 'bg-card border-border', disabled ? 'opacity-40' : 'active:opacity-80' )}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}

export default function SetPinScreen() {
  const { t } = useTranslation();
  const [stage, setStage] = useState<'enter' | 'confirm'>('enter');
  const [firstPin, setFirstPin] = useState('');
  const [pin, setPinValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const setEnabled = useAppLockStore((s) => s.setEnabled);

  const shakeX = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shakeX.value }] }));

  const triggerShake = () => {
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
  };

  async function handleComplete(value: string) {
    if (stage === 'enter') {
      setFirstPin(value);
      setPinValue('');
      setStage('confirm');
      return;
    }
    if (value !== firstPin) {
      setIsError(true);
      triggerHaptic('error');
      triggerShake();
      setError(t('security.pinsDontMatch'));
      setTimeout(() => setIsError(false), 800);
      setPinValue('');
      setFirstPin('');
      setStage('enter');
      return;
    }
    
    setIsSuccess(true);
    triggerHaptic('success');
    await setPin(value);
    setEnabled(true);
    setTimeout(() => {
      router.replace('/settings/app-lock');
    }, 250);
  }

  function press(digit: string) {
    if (isSuccess) return;
    const next = (pin + digit).slice(0, 4);
    setPinValue(next);
    setError(null);
    if (next.length === 4) {
      handleComplete(next);
    }
  }

  function backspace() {
    if (isSuccess || pin.length === 0) return;
    setPinValue((p) => p.slice(0, -1));
    setError(null);
  }

  return (
    <Screen>
      <PageHeader
        title={stage === 'enter' ? t('security.set4DigitPin') : t('security.confirm4DigitPin')}
        showBack
      />

      <View className="flex-1 items-center justify-center px-6">
        <View className="items-center mb-6 mt-2">
          <View className="h-16 w-16 rounded-full bg-primary/10 items-center justify-center mb-4">
            <Icon as={ShieldCheck} size={32} className="text-primary" />
          </View>

          <Text className="text-base font-bold text-foreground text-center">
            {stage === 'enter' ? t('security.choosePinDesc') : t('security.confirmPinDesc')}
          </Text>
          <Text className="text-xs text-muted-foreground text-center mt-1 mb-8">
            {t('security.pinHelpText')}
          </Text>
        </View>

        <Animated.View
          className="flex-row items-center justify-center"
          style={[shakeStyle, { marginBottom: 48 }]}
        >
          {[0, 1, 2, 3].map((i) => (
            <PinDot
              key={i}
              index={i}
              filled={i < pin.length}
              isError={!!error}
              isSuccess={isSuccess}
              style={{ marginHorizontal: 12 }}
            />
          ))}
        </Animated.View>

        {error && <Text className="text-destructive font-semibold text-xs mb-4 text-center">{error}</Text>}

        <View className="items-center justify-center">
          {/* Row 1 */}
          <View className="flex-row justify-center" style={{ marginBottom: 20 }}>
            {['1', '2', '3'].map((d) => (
              <KeypadButton
                key={d}
                onPress={() => press(d)}
                disabled={isSuccess}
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
                disabled={isSuccess}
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
                disabled={isSuccess}
                accessibilityLabel={`Digit ${d}`}
                style={{ marginHorizontal: 12 }}
              >
                <Text className="text-2xl font-bold text-foreground">{d}</Text>
              </KeypadButton>
            ))}
          </View>

          {/* Row 4 */}
          <View className="flex-row justify-center">
            <View style={{ width: 64, height: 64, marginHorizontal: 12 }} />

            <KeypadButton
              onPress={() => press('0')}
              disabled={isSuccess}
              accessibilityLabel="Digit 0"
              style={{ marginHorizontal: 12 }}
            >
              <Text className="text-2xl font-bold text-foreground">0</Text>
            </KeypadButton>

            <KeypadButton
              onPress={backspace}
              disabled={isSuccess || pin.length === 0}
              variant="destructive"
              accessibilityLabel="Delete Last Digit"
              style={{ marginHorizontal: 12 }}
            >
              <Icon as={Delete} size={22} className="text-muted-foreground" />
            </KeypadButton>
          </View>
        </View>
      </View>
    </Screen>
  );
}
