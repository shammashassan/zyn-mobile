import * as React from 'react';
import { View, KeyboardAvoidingView, Platform, Pressable, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { OnboardingProgress } from '@/components/shared/onboarding-progress';
import { Text } from '@/components/ui/text';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { useOnboardingStore, CURRENCIES } from '@/stores/onboardingStore';
import { useTranslation } from '@/lib/i18n';
import { cn } from '@/lib/utils';

export default function Step2() {
  const { currencyCode, phone, address, setField } = useOnboardingStore();
  const { t } = useTranslation();

  return (
    <Screen>
      <OnboardingProgress step={2} />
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

            <Text className="text-3xl font-black text-foreground mb-1">{t('onboarding.currencyAndContact')}</Text>
            <Text className="text-xs font-semibold text-muted-foreground mb-6">
              {t('onboarding.step2Subtitle')}
            </Text>

            <Card className="p-4 rounded-card bg-card border border-border mb-4 shadow-sm">
              <Text className="text-xs font-semibold text-muted-foreground mb-2">{t('settings.operatingCurrency')}</Text>
              <View className="flex-row flex-wrap gap-2 mb-4">
                {CURRENCIES.map((c) => (
                  <Pressable
                    key={c.code}
                    onPress={() => {
                      setField('currencyCode', c.code);
                      setField('currencySymbol', c.symbol);
                    }}
                    className={cn( 'rounded-xl border px-3.5 py-2 active:opacity-90', currencyCode === c.code ? 'border-primary bg-primary/10' : 'border-border bg-muted', )}
                  >
                    <Text
                      className={cn( 'text-xs font-bold', currencyCode === c.code ? 'text-primary' : 'text-muted-foreground', )}
                    >
                      {c.symbol} {c.code}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text className="text-xs font-semibold text-muted-foreground mb-1.5 mt-2">
                {t('onboarding.phoneOptional')}
              </Text>
              <Input
                placeholder="+91 98765 43210"
                value={phone}
                onChangeText={(v) => setField('phone', v)}
                keyboardType="phone-pad"
                className="rounded-xl border border-border px-3.5 py-2.5 text-sm mb-4"
              />

              <Text className="text-xs font-semibold text-muted-foreground mb-1.5">
                {t('onboarding.addressOptional')}
              </Text>
              <Input
                placeholder={t('onboarding.addressPlaceholder')}
                value={address}
                onChangeText={(v) => setField('address', v)}
                className="rounded-xl border border-border px-3.5 py-2.5 text-sm"
              />
            </Card>
          </View>

          <View className="px-6 mt-4">
            <Button onPress={() => router.push('/onboarding/step-3')} className="rounded-2xl h-12 bg-primary shadow-sm">
              <Text className="font-bold text-primary-foreground text-base">{t('onboarding.continueToTax')}</Text>
            </Button>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
