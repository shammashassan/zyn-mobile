import * as React from 'react';
import { useState } from 'react';
import { View, ScrollView, Keyboard } from 'react-native';
import { Receipt, CheckCircle2, Sparkles } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { PageHeader } from '@/components/shared/page-header';
import { useSettings, useUpdateSettings } from '@/hooks/useSettings';
import { SETTINGS_KEYS, type SettingsMap } from '@/repositories/settings.repo';
import { useUiStore } from '@/stores/uiStore';
import { useTranslation } from '@/lib/i18n';

export default function ReceiptSettingsScreen() {
  const { data: settings, isLoading } = useSettings();
  const { t } = useTranslation();

  return (
    <Screen>
      <PageHeader
        title={t('settings.receiptCustomization')}
        subtitle={t('settings.receiptSubtitle')}
        showBack
      />
      {!isLoading && <ReceiptForm initial={settings ?? {}} />}
    </Screen>
  );
}

function ReceiptForm({ initial }: { initial: SettingsMap }) {
  const updateSettings = useUpdateSettings();
  const showToast = useUiStore((s) => s.showToast);
  const { t } = useTranslation();

  const businessName = initial[SETTINGS_KEYS.businessName] || t('settings.businessIdentity');
  const currencySymbol = initial[SETTINGS_KEYS.currencySymbol] || '₹';
  const [receiptFooter, setReceiptFooter] = useState(
    initial[SETTINGS_KEYS.receiptFooter] ?? t('settings.receiptDefaultFooter')
  );
  const [saving, setSaving] = useState(false);

  const isDirty = receiptFooter !== (initial[SETTINGS_KEYS.receiptFooter] ?? '');

  async function save() {
    Keyboard.dismiss();
    setSaving(true);
    try {
      await updateSettings.mutateAsync({
        [SETTINGS_KEYS.receiptFooter]: receiptFooter,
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
      keyboardShouldPersistTaps="handled"
    >
      <Card className="p-4 rounded-card bg-card border border-border mt-1 mb-4 shadow-sm">
        <View className="flex-row items-center gap-2 mb-3">
          <Icon as={Receipt} size={18} className="text-primary" />
          <Text className="text-sm font-bold text-foreground">
            {t('settings.receiptCustomization')}
          </Text>
        </View>

        <View className="gap-2">
          <Text className="text-xs font-semibold text-foreground">
            {t('settings.receiptFooterMessage')}
          </Text>
          <Input
            value={receiptFooter}
            onChangeText={setReceiptFooter}
            placeholder={t('settings.receiptFooterPlaceholder')}
            multiline
            numberOfLines={3}
            className="rounded-xl border border-border px-3.5 py-2.5 text-sm min-h-[70px]"
          />
          <Text className="text-[11px] text-muted-foreground">
            {t('settings.receiptFooterHint')}
          </Text>
        </View>
      </Card>

      {/* Simulated Thermal Receipt Preview */}
      <View className="mb-4">
        <View className="flex-row items-center gap-1.5 mb-2 px-1">
          <Icon as={Sparkles} size={14} className="text-primary" />
          <Text className="text-xs font-bold text-foreground uppercase tracking-wider">
            {t('settings.thermalSlipPreview')}
          </Text>
        </View>

        <View className="rounded-card border border-border bg-muted/40 p-4 shadow-sm">
          <View className="bg-white dark:bg-zinc-950 p-4 rounded-xl border border-border shadow-xs">
            <View className="items-center mb-3">
              <Text className="text-xs font-black text-foreground uppercase tracking-wider text-center">
                {businessName}
              </Text>
              <Text className="text-[10px] text-muted-foreground font-mono mt-0.5">
                Receipt #SALE-260926-1001
              </Text>
              <Text className="text-[10px] text-muted-foreground font-mono">
                {new Date().toLocaleDateString()} • {t('settings.counterNum', { num: 1 })}
              </Text>
            </View>

            <View className="border-t border-b border-dashed border-border py-2 mb-3 gap-1">
              <View className="flex-row justify-between">
                <Text className="text-[11px] text-foreground font-mono">1x Espresso Roast</Text>
                <Text className="text-[11px] text-foreground font-mono">{currencySymbol} 150.00</Text>
              </View>
              <View className="flex-row justify-between">
                <Text className="text-[11px] text-foreground font-mono">2x Butter Croissant</Text>
                <Text className="text-[11px] text-foreground font-mono">{currencySymbol} 180.00</Text>
              </View>
            </View>

            <View className="flex-row justify-between mb-3">
              <Text className="text-xs font-bold text-foreground font-mono">
                {t('reports.totalPaid').toUpperCase()}
              </Text>
              <Text className="text-xs font-bold text-foreground font-mono">{currencySymbol} 330.00</Text>
            </View>

            <View className="border-t border-dashed border-border pt-3 items-center">
              <Text className="text-[11px] text-muted-foreground text-center italic">
                {receiptFooter || t('settings.receiptDefaultFooter')}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Save Button */}
      {isDirty && (
        <View className="mb-4">
          <Button
            onPress={save}
            loading={saving}
            className="rounded-2xl h-11 bg-primary active:opacity-90 shadow-sm"
          >
            <Text className="font-semibold text-sm text-primary-foreground">
              {t('common.save')}
            </Text>
          </Button>
        </View>
      )}
    </ScrollView>
  );
}
