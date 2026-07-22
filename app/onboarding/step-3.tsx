import * as React from 'react';
import { useState } from 'react';
import { View, KeyboardAvoidingView, Platform, Pressable, ScrollView, Switch } from 'react-native';
import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { OnboardingProgress } from '@/components/shared/onboarding-progress';
import { Text } from '@/components/ui/text';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useOnboardingStore } from '@/stores/onboardingStore';
import { useUpdateSettings } from '@/hooks/useSettings';
import { SETTINGS_KEYS } from '@/repositories/settings.repo';
import { seedDefaultExpenseCategories } from '@/repositories/expense-categories.repo';
import { requestNotificationPermission } from '@/lib/notifications';
import { useQueryClient } from '@tanstack/react-query';

export default function Step3() {
  const {
    businessName,
    businessType,
    logoPath,
    currencyCode,
    currencySymbol,
    phone,
    address,
    taxEnabled,
    taxLabel,
    taxNumber,
    taxRate,
    receiptFooter,
    setField,
  } = useOnboardingStore();
  const updateSettings = useUpdateSettings();
  const queryClient = useQueryClient();
  const [submitting, setSubmitting] = useState(false);

  async function finish() {
    setSubmitting(true);
    try {
      await updateSettings.mutateAsync({
        [SETTINGS_KEYS.businessName]: businessName,
        [SETTINGS_KEYS.businessType]: businessType,
        [SETTINGS_KEYS.logoPath]: logoPath,
        [SETTINGS_KEYS.businessCurrency]: currencyCode,
        [SETTINGS_KEYS.currencySymbol]: currencySymbol,
        [SETTINGS_KEYS.phone]: phone,
        [SETTINGS_KEYS.address]: address,
        [SETTINGS_KEYS.taxEnabled]: String(taxEnabled),
        [SETTINGS_KEYS.taxLabel]: taxLabel,
        [SETTINGS_KEYS.taxNumber]: taxNumber,
        [SETTINGS_KEYS.taxRate]: taxRate || '0',
        [SETTINGS_KEYS.receiptFooter]: receiptFooter,
        [SETTINGS_KEYS.appLockEnabled]: 'false',
        [SETTINGS_KEYS.onboardingComplete]: 'true',
      });
      await seedDefaultExpenseCategories();
      await requestNotificationPermission();
      queryClient.invalidateQueries();
      router.replace('/(tabs)');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Screen>
      <OnboardingProgress step={3} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
        <ScrollView className="flex-1 px-6 pt-8" keyboardShouldPersistTaps="handled">
          <Pressable onPress={() => router.back()} className="mb-4 flex-row items-center">
            <ChevronLeft size={20} color="#64748b" />
            <Text className="text-neutral-500 ml-1">Back</Text>
          </Pressable>

          <Text className="text-3xl font-bold mb-1">Tax settings</Text>
          <Text className="text-neutral-500 mb-8">You can change these anytime in Settings</Text>

          <View className="flex-row items-center justify-between mb-5">
            <Text className="text-base font-medium">Enable tax on sales</Text>
            <Switch value={taxEnabled} onValueChange={(v) => setField('taxEnabled', v)} />
          </View>

          {taxEnabled && (
            <>
              <Text className="text-sm font-medium mb-2 text-neutral-700">Tax label</Text>
              <View className="flex-row gap-2 mb-5">
                {['GST', 'VAT', 'Tax'].map((label) => (
                  <Pressable
                    key={label}
                    onPress={() => setField('taxLabel', label)}
                    className={`rounded-full border px-4 py-2 ${
                      taxLabel === label ? 'border-primary bg-primary-light' : 'border-border'
                    }`}
                  >
                    <Text className={taxLabel === label ? 'text-primary font-semibold' : ''}>
                      {label}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text className="text-sm font-medium mb-2 text-neutral-700">Tax number (optional)</Text>
              <Input
                placeholder="29XXXXX1234Z1ZX"
                value={taxNumber}
                onChangeText={(v) => setField('taxNumber', v)}
                className="mb-5"
              />

              <Text className="text-sm font-medium mb-2 text-neutral-700">Default tax rate (%)</Text>
              <Input
                placeholder="5"
                value={taxRate}
                onChangeText={(v) => setField('taxRate', v)}
                keyboardType="decimal-pad"
                className="mb-5"
              />
            </>
          )}

          <Text className="text-sm font-medium mb-2 text-neutral-700">Receipt footer (optional)</Text>
          <Input
            placeholder="Thank you! Visit again."
            value={receiptFooter}
            onChangeText={(v) => setField('receiptFooter', v)}
            className="mb-5"
          />
        </ScrollView>

        <View className="px-6 pb-6">
          <Button onPress={finish} loading={submitting}>
            <Text>Get Started →</Text>
          </Button>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
