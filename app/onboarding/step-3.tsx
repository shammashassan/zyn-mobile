import * as React from 'react';
import { useState } from 'react';
import { View, KeyboardAvoidingView, Platform, Pressable, ScrollView, Switch } from 'react-native';
import { router } from 'expo-router';
import { ChevronLeft, CheckCircle2 } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { OnboardingProgress } from '@/components/shared/onboarding-progress';
import { Text } from '@/components/ui/text';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { useOnboardingStore } from '@/stores/onboardingStore';
import { useUpdateSettings } from '@/hooks/useSettings';
import { SETTINGS_KEYS } from '@/repositories/settings.repo';
import { seedDefaultExpenseCategories } from '@/repositories/expense-categories.repo';
import { requestNotificationPermission } from '@/lib/notifications';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { initTrial } from '@/services/trial.service';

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
  const { t } = useTranslation();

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
      await initTrial();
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
        <ScrollView contentContainerClassName="flex-grow justify-between pb-6" keyboardShouldPersistTaps="handled">
          <View className="px-6 pt-4">
            <Pressable
              onPress={() => router.back()}
              className="mb-3 flex-row items-center gap-1 self-start py-1 px-2 -ml-2 rounded-lg active:bg-muted"
            >
              <Icon as={ChevronLeft} size={20} className="text-muted-foreground" />
              <Text className="text-xs font-semibold text-muted-foreground">{t('common.back')}</Text>
            </Pressable>

            <Text className="text-3xl font-black text-foreground mb-1">{t('onboarding.taxAndReceipts')}</Text>
            <Text className="text-xs font-semibold text-muted-foreground mb-6">
              {t('onboarding.step3Subtitle')}
            </Text>

            <Card className="p-4 rounded-card bg-card border border-border mb-4 shadow-sm">
              <View className="flex-row items-center justify-between pb-3 border-b border-border">
                <View>
                  <Text className="text-sm font-bold text-foreground">{t('settings.enableSalesTax')}</Text>
                  <Text className="text-xs text-muted-foreground">{t('settings.applyTaxAutomatically')}</Text>
                </View>
                <Switch value={taxEnabled} onValueChange={(v) => setField('taxEnabled', v)} />
              </View>

              {taxEnabled && (
                <View className="pt-3">
                  <Text className="text-xs font-semibold text-muted-foreground mb-2">{t('settings.taxLabel')}</Text>
                  <View className="flex-row gap-2 mb-4">
                    {['GST', 'VAT', 'Tax'].map((label) => (
                      <Pressable
                        key={label}
                        onPress={() => setField('taxLabel', label)}
                        className={cn( 'flex-1 items-center rounded-xl border py-2.5 active:opacity-90', taxLabel === label ? 'border-primary bg-primary/10' : 'border-border bg-muted', )}
                      >
                        <Text
                          className={cn( 'text-xs font-bold', taxLabel === label ? 'text-primary' : 'text-muted-foreground', )}
                        >
                          {label}
                        </Text>
                      </Pressable>
                    ))}
                  </View>

                  <Text className="text-xs font-semibold text-muted-foreground mb-1.5">
                    {t('onboarding.taxIdOptional')}
                  </Text>
                  <Input
                    placeholder={t('onboarding.taxIdPlaceholder')}
                    value={taxNumber}
                    onChangeText={(v) => setField('taxNumber', v)}
                    className="rounded-xl border border-border px-3.5 py-2.5 text-sm mb-4"
                  />

                  <Text className="text-xs font-semibold text-muted-foreground mb-1.5">
                    {t('settings.defaultTaxRate')}
                  </Text>
                  <Input
                    placeholder={t('onboarding.taxRatePlaceholder')}
                    value={taxRate}
                    onChangeText={(v) => setField('taxRate', v)}
                    keyboardType="decimal-pad"
                    className="rounded-xl border border-border px-3.5 py-2.5 text-sm mb-4"
                  />
                </View>
              )}

              <View className="pt-2">
                <Text className="text-xs font-semibold text-muted-foreground mb-1.5">
                  {t('settings.receiptFooter')}
                </Text>
                <Input
                  placeholder={t('onboarding.receiptFooterPlaceholder')}
                  value={receiptFooter}
                  onChangeText={(v) => setField('receiptFooter', v)}
                  className="rounded-xl border border-border px-3.5 py-2.5 text-sm"
                />
              </View>
            </Card>
          </View>

          <View className="px-6 mt-4">
            <Button onPress={finish} loading={submitting} className="rounded-2xl h-12 bg-primary shadow-sm">
              <View className="flex-row items-center justify-center gap-2">
                <Icon as={CheckCircle2} size={18} className="text-primary-foreground" />
                <Text className="font-bold text-primary-foreground text-base">{t('onboarding.completeSetup')}</Text>
              </View>
            </Button>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
