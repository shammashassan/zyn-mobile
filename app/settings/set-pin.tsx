import * as React from 'react';
import { useState } from 'react';
import { View, Pressable } from 'react-native';
import { router } from 'expo-router';
import { X, Delete } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { setPin } from '@/services/auth.service';
import { useAppLockStore } from '@/stores/appLockStore';

export default function SetPinScreen() {
  const [stage, setStage] = useState<'enter' | 'confirm'>('enter');
  const [firstPin, setFirstPin] = useState('');
  const [pin, setPinValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const setEnabled = useAppLockStore((s) => s.setEnabled);

  async function handleComplete(value: string) {
    if (stage === 'enter') {
      setFirstPin(value);
      setPinValue('');
      setStage('confirm');
      return;
    }
    if (value !== firstPin) {
      setError("PINs don't match — try again");
      setPinValue('');
      setFirstPin('');
      setStage('enter');
      return;
    }
    await setPin(value);
    setEnabled(true);
    router.replace('/settings/app-lock');
  }

  function press(digit: string) {
    const next = (pin + digit).slice(0, 4);
    setPinValue(next);
    setError(null);
    if (next.length === 4) {
      handleComplete(next);
    }
  }

  return (
    <Screen>
      <View className="flex-row items-center justify-between px-4 pt-2 pb-2">
        <Text className="text-lg font-semibold">{stage === 'enter' ? 'Set PIN' : 'Confirm PIN'}</Text>
        <Pressable onPress={() => router.back()} className="p-2">
          <X size={20} color="#64748b" />
        </Pressable>
      </View>

      <View className="flex-1 items-center justify-center px-8">
        <Text className="text-neutral-500 mb-8">
          {stage === 'enter' ? 'Choose a 4-digit PIN' : 'Enter it again to confirm'}
        </Text>

        <View className="flex-row gap-4 mb-6">
          {[0, 1, 2, 3].map((i) => (
            <View
              key={i}
              className={`h-4 w-4 rounded-full border-2 border-primary ${i < pin.length ? 'bg-primary' : 'bg-transparent'}`}
            />
          ))}
        </View>

        {error && <Text className="text-danger text-sm mb-4">{error}</Text>}

        <View className="flex-row flex-wrap justify-center gap-4 w-64">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
            <Pressable
              key={d}
              onPress={() => press(d)}
              className="h-16 w-16 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-700"
            >
              <Text className="text-2xl font-medium">{d}</Text>
            </Pressable>
          ))}
          <View className="h-16 w-16" />
          <Pressable
            onPress={() => press('0')}
            className="h-16 w-16 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-700"
          >
            <Text className="text-2xl font-medium">0</Text>
          </Pressable>
          <Pressable
            onPress={() => setPinValue((p) => p.slice(0, -1))}
            className="h-16 w-16 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-700"
          >
            <Delete size={20} color="#334155" />
          </Pressable>
        </View>
      </View>
    </Screen>
  );
}
