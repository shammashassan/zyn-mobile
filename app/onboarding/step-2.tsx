import * as React from 'react';
import { View, KeyboardAvoidingView, Platform, Pressable, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import { Screen } from '@/components/shared/screen';
import { OnboardingProgress } from '@/components/shared/onboarding-progress';
import { Text } from '@/components/ui/text';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useOnboardingStore, CURRENCIES } from '@/stores/onboardingStore';
import { cn } from '@/lib/utils';

export default function Step2() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { currencyCode, phone, address, setField } = useOnboardingStore();

  return (
    <Screen>
      <OnboardingProgress step={2} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
        <ScrollView className="flex-1 px-6 pt-8" keyboardShouldPersistTaps="handled">
          <Pressable onPress={() => router.back()} className="mb-4 flex-row items-center">
            <ChevronLeft size={20} color={isDark ? '#94a3b8' : '#64748b'} />
            <Text className="text-neutral-500 dark:text-neutral-400 ml-1">Back</Text>
          </Pressable>

          <Text className="text-3xl font-bold mb-1">Currency & contact</Text>
          <Text className="text-neutral-500 dark:text-neutral-400 mb-8">How should we show your numbers?</Text>

          <Text className="text-sm font-medium mb-2 text-neutral-700 dark:text-neutral-300">Currency</Text>
          <View className="flex-row flex-wrap gap-2 mb-6">
            {CURRENCIES.map((c) => (
              <Pressable
                key={c.code}
                onPress={() => {
                  setField('currencyCode', c.code);
                  setField('currencySymbol', c.symbol);
                }}
                className={cn(
                  'rounded-full border px-4 py-2',
                  currencyCode === c.code
                    ? 'border-primary bg-primary-light dark:bg-primary-dark/20'
                    : 'border-border dark:border-border-dark bg-white dark:bg-surface-dark',
                )}
              >
                <Text className={currencyCode === c.code ? 'text-primary dark:text-blue-400 font-semibold' : 'text-neutral-700 dark:text-neutral-300'}>
                  {c.symbol} {c.code}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text className="text-sm font-medium mb-2 text-neutral-700 dark:text-neutral-300">Phone (optional)</Text>
          <Input
            placeholder="+91 98765 43210"
            value={phone}
            onChangeText={(v) => setField('phone', v)}
            keyboardType="phone-pad"
            className="mb-5"
          />

          <Text className="text-sm font-medium mb-2 text-neutral-700 dark:text-neutral-300">Address (optional)</Text>
          <Input
            placeholder="12 Market Street, Kozhikode"
            value={address}
            onChangeText={(v) => setField('address', v)}
            className="mb-5"
          />
        </ScrollView>

        <View className="px-6 pb-6">
          <Button onPress={() => router.push('/onboarding/step-3')}>
            <Text>Continue</Text>
          </Button>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
