import * as React from 'react';
import { useState } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { Layers, CheckCircle2, ShieldCheck, Sparkles, Hash } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { PageHeader } from '@/components/shared/page-header';
import { useSettings, useUpdateSettings } from '@/hooks/useSettings';
import { SETTINGS_KEYS, type SettingsMap } from '@/repositories/settings.repo';
import { useSubscriptionStatus } from '@/hooks/useTrial';
import { useUiStore } from '@/stores/uiStore';
import { useTranslation } from '@/lib/i18n';
import { cn } from '@/lib/utils';

export default function CounterSettingsScreen() {
  const { data: settings, isLoading } = useSettings();
  const { t } = useTranslation();

  return (
    <Screen>
      <PageHeader
        title={t('settings.counterRegister')}
        subtitle={t('settings.counterRegisterSub')}
        showBack
      />
      {!isLoading && <CounterForm initial={settings ?? {}} />}
    </Screen>
  );
}

function CounterForm({ initial }: { initial: SettingsMap }) {
  const updateSettings = useUpdateSettings();
  const showToast = useUiStore((s) => s.showToast);
  const { t } = useTranslation();
  const { data: subStatus } = useSubscriptionStatus();

  const [counterNumber, setCounterNumber] = useState<number>(
    parseInt(initial[SETTINGS_KEYS.counterNumber] ?? '0', 10) || 0
  );
  const [saving, setSaving] = useState(false);

  function getInvoicePreview(num: number): string {
    const d = new Date();
    const yy = String(d.getFullYear()).slice(-2);
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const prefix = num > 0 ? `SALE-${yy}${mm}${dd}-${num}001` : `SALE-${yy}${mm}${dd}-0001`;
    return prefix;
  }

  async function handleSelectCounter(num: number) {
    setCounterNumber(num);
    setSaving(true);
    try {
      await updateSettings.mutateAsync({
        [SETTINGS_KEYS.counterNumber]: num > 0 ? String(num) : null,
      });
      showToast(t('settings.profileUpdated'), 'success');
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScrollView
      className="flex-1 px-4"
      contentContainerStyle={{ paddingBottom: 60 }}
    >
      <Card className="p-4 rounded-card bg-card border border-border mt-1 mb-4 shadow-sm">
        <View className="flex-row items-center justify-between mb-2">
          <View className="flex-row items-center gap-2">
            <Icon as={Layers} size={18} className="text-primary" />
            <Text className="text-sm font-bold text-foreground">
              {t('settings.counterRegister')}
            </Text>
          </View>
          <View
            className={cn(
              'px-2 py-0.5 rounded-full border',
              counterNumber > 0
                ? 'bg-primary/10 border-primary/30'
                : 'bg-muted border-border'
            )}
          >
            <Text
              className={cn(
                'text-[10px] font-extrabold font-mono',
                counterNumber > 0 ? 'text-primary' : 'text-muted-foreground'
              )}
            >
              {counterNumber > 0
                ? t('settings.counterNum', { num: counterNumber }).toUpperCase()
                : t('settings.singleRegisterBadge').toUpperCase()}
            </Text>
          </View>
        </View>

        <Text className="text-xs text-muted-foreground mb-4">
          {t('settings.counterRegisterDesc')}
        </Text>

        {/* Counter Selection Grid */}
        <View className="flex-row flex-wrap gap-2.5 mb-4">
          {[
            { num: 0, label: t('settings.singleCounter') },
            { num: 1, label: t('settings.counterNum', { num: 1 }) },
            { num: 2, label: t('settings.counterNum', { num: 2 }) },
            { num: 3, label: t('settings.counterNum', { num: 3 }) },
            { num: 4, label: t('settings.counterNum', { num: 4 }) },
            { num: 5, label: t('settings.counterNum', { num: 5 }) },
          ].map((item) => {
            const isSelected = counterNumber === item.num;
            return (
              <Pressable
                key={item.num}
                onPress={() => handleSelectCounter(item.num)}
                disabled={saving}
                className={cn(
                  'px-3.5 py-2.5 rounded-xl border transition-all active:scale-95',
                  isSelected
                    ? 'border-primary bg-primary/10 shadow-xs'
                    : 'border-border bg-card'
                )}
              >
                <Text
                  className={cn(
                    'text-xs font-bold',
                    isSelected ? 'text-primary' : 'text-muted-foreground'
                  )}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Live Invoice Preview Box */}
        <View className="rounded-xl border border-dashed border-primary/40 bg-primary/5 p-3.5 flex-row items-center justify-between">
          <View>
            <Text className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">
              {t('settings.counterPreview')}
            </Text>
            <Text className="text-base font-extrabold text-foreground font-mono mt-0.5">
              {getInvoicePreview(counterNumber)}
            </Text>
          </View>
          <View className="h-8 px-3 rounded-full bg-primary/15 items-center justify-center">
            <Text className="text-xs font-bold text-primary">
              {counterNumber === 0
                ? t('settings.singleRegisterBadge')
                : t('settings.counterNum', { num: counterNumber })}
            </Text>
          </View>
        </View>
      </Card>

      {/* Bottom Notice: Centralized Web Management (matching backup.tsx and cashier-security.tsx) */}
      <View className="flex-row items-start gap-2.5 p-3.5 rounded-2xl bg-muted/40 border border-border mb-3">
        <Icon as={ShieldCheck} size={18} className="text-primary mt-0.5 shrink-0" />
        <View className="flex-1">
          <Text className="text-xs text-muted-foreground leading-relaxed">
            <Text className="font-semibold text-foreground">{t('settings.centralizedWebManagementLabel')}: </Text>
            {t('settings.centralizedWebManagementDesc')}
          </Text>
          {subStatus?.isSubscription && (
            <View className="mt-2.5 pt-2.5 border-t border-border/60 flex-row items-center justify-between">
              <Text className="text-[10px] text-muted-foreground">{t('settings.terminalUuid')}</Text>
              <Text className="text-[10px] font-mono font-bold text-foreground">
                {subStatus.deviceId}
              </Text>
            </View>
          )}
        </View>
      </View>
    </ScrollView>
  );
}
