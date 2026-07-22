import * as React from 'react';
import { useState, useEffect, useCallback, useRef } from 'react';
import { View, Pressable } from 'react-native';
import { router } from 'expo-router';
import Animated, { useSharedValue, useAnimatedStyle, withSequence, withTiming } from 'react-native-reanimated';
import { Fingerprint, Delete, Store } from 'lucide-react-native';
import { Text } from '@/components/ui/text';
import { verifyPin, attemptBiometric, isBiometricAvailable } from '@/services/auth.service';
import { useAppLockStore } from '@/stores/appLockStore';
import { useSettings } from '@/hooks/useSettings';

const MAX_ATTEMPTS = 5;
const COOLDOWN_SECONDS = 30;

export default function LockScreen() {
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [cooldownUntil, setCooldownUntil] = useState<number | null>(null);
  const [cooldownRemaining, setCooldownRemaining] = useState(0);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const biometricTried = useRef(false);

  const unlock = useAppLockStore((s) => s.unlock);
  const biometricEnabled = useAppLockStore((s) => s.biometricEnabled);
  const { data: settings } = useSettings();
  const businessName = settings?.business_name || 'ZynMobile';

  const shakeX = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shakeX.value }] }));

  const triggerShake = useCallback(() => {
    // eslint-disable-next-line react-hooks/immutability -- Reanimated shared values are mutated via `.value` by design; this isn't React state.
    shakeX.value = withSequence(
      withTiming(-10, { duration: 50 }),
      withTiming(10, { duration: 50 }),
      withTiming(-10, { duration: 50 }),
      withTiming(0, { duration: 50 }),
    );
  }, [shakeX]);

  const succeed = useCallback(() => {
    unlock();
    router.replace('/(tabs)');
  }, [unlock]);

  const tryBiometric = useCallback(async () => {
    const available = await isBiometricAvailable();
    setBiometricAvailable(available);
    if (available && biometricEnabled && !biometricTried.current) {
      biometricTried.current = true;
      const success = await attemptBiometric();
      if (success) succeed();
    }
  }, [biometricEnabled, succeed]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- kicks off an async biometric prompt on mount; setState happens inside its own await chain, not synchronously.
    tryBiometric();
  }, [tryBiometric]);

  useEffect(() => {
    if (!cooldownUntil) return;
    const interval = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((cooldownUntil - Date.now()) / 1000));
      setCooldownRemaining(remaining);
      if (remaining <= 0) {
        setCooldownUntil(null);
        setAttempts(0);
        clearInterval(interval);
      }
    }, 250);
    return () => clearInterval(interval);
  }, [cooldownUntil]);

  async function submitPin(value: string) {
    if (cooldownUntil) return;
    const success = await verifyPin(value);
    if (success) {
      succeed();
      return;
    }
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    setPin('');
    triggerShake();
    if (nextAttempts >= MAX_ATTEMPTS) {
      setError(`Too many attempts. Try again in ${COOLDOWN_SECONDS}s.`);
      // eslint-disable-next-line react-hooks/purity -- runs inside an onPress-triggered event handler, not a render body.
      setCooldownUntil(Date.now() + COOLDOWN_SECONDS * 1000);
    } else {
      setError('Wrong PIN');
    }
  }

  function press(digit: string) {
    if (cooldownUntil) return;
    const next = (pin + digit).slice(0, 4);
    setPin(next);
    setError(null);
    if (next.length === 4) {
      submitPin(next);
    }
  }

  function backspace() {
    setPin((p) => p.slice(0, -1));
  }

  return (
    <View className="flex-1 bg-background dark:bg-background-dark items-center justify-center px-8">
      <View className="h-16 w-16 items-center justify-center rounded-full bg-primary-light mb-4">
        <Store size={28} color="#2563eb" />
      </View>
      <Text className="text-xl font-bold mb-1">{businessName}</Text>
      <Text className="text-neutral-500 mb-8">Enter your PIN to unlock</Text>

      <Animated.View style={shakeStyle} className="flex-row gap-4 mb-6">
        {[0, 1, 2, 3].map((i) => (
          <View
            key={i}
            className={`h-4 w-4 rounded-full border-2 border-primary ${i < pin.length ? 'bg-primary' : 'bg-transparent'}`}
          />
        ))}
      </Animated.View>

      {error && <Text className="text-danger text-sm mb-4">{error}</Text>}
      {cooldownUntil && <Text className="text-danger text-sm mb-4">{cooldownRemaining}s remaining</Text>}

      <View className="flex-row flex-wrap justify-center gap-4 w-64 mb-4">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <Pressable
            key={d}
            onPress={() => press(d)}
            disabled={!!cooldownUntil}
            className="h-16 w-16 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-700 disabled:opacity-40"
          >
            <Text className="text-2xl font-medium">{d}</Text>
          </Pressable>
        ))}
        {biometricAvailable && biometricEnabled ? (
          <Pressable
            onPress={tryBiometric}
            className="h-16 w-16 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-700"
          >
            <Fingerprint size={22} color="#2563eb" />
          </Pressable>
        ) : (
          <View className="h-16 w-16" />
        )}
        <Pressable
          onPress={() => press('0')}
          disabled={!!cooldownUntil}
          className="h-16 w-16 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-700 disabled:opacity-40"
        >
          <Text className="text-2xl font-medium">0</Text>
        </Pressable>
        <Pressable
          onPress={backspace}
          disabled={!!cooldownUntil}
          className="h-16 w-16 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-700 disabled:opacity-40"
        >
          <Delete size={20} color="#334155" />
        </Pressable>
      </View>
    </View>
  );
}
