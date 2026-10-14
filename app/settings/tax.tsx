import * as React from 'react';
import { useState } from 'react';
import { View, ScrollView, Pressable, Switch, Keyboard } from 'react-native';
import { Percent, FileText, CheckCircle2 } from 'lucide-react-native';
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
import { cn } from '@/lib/utils';

const TAX_LABELS = ['GST', 'VAT', 'TAX', 'Sales Tax'];

export default function TaxSettingsScreen() {
  const { data: settings, isLoading } = useSettings();
  const { t } = useTranslation();

  return (
    <Screen>
      <PageHeader
        title={t('settings.taxAndCompliance')}
        subtitle={t('settings.taxSubtitle')}
        showBack
      />
      {!isLoading && <TaxForm initial={settings ?? {}} />}
    </Screen>
  );
}

function TaxForm({ initial }: { initial: SettingsMap }) {
  const updateSettings = useUpdateSettings();
  const showToast = useUiStore((s) => s.showToast);
  const { t } = useTranslation();

  const [taxEnabled, setTaxEnabled] = useState(initial[SETTINGS_KEYS.taxEnabled] === 'true');
  const [taxRate, setTaxRate] = useState(initial[SETTINGS_KEYS.taxRate] ?? '');
  const [taxLabel, setTaxLabel] = useState(initial[SETTINGS_KEYS.taxLabel] ?? 'GST');
  const [taxNumber, setTaxNumber] = useState(initial[SETTINGS_KEYS.taxNumber] ?? '');
  const [saving, setSaving] = useState(false);

  const isDirty =
    taxEnabled !== (initial[SETTINGS_KEYS.taxEnabled] === 'true') ||
    taxRate !== (initial[SETTINGS_KEYS.taxRate] ?? '') ||
    taxLabel !== (initial[SETTINGS_KEYS.taxLabel] ?? 'GST') ||
    taxNumber !== (initial[SETTINGS_KEYS.taxNumber] ?? '');

  async function save() {
    Keyboard.dismiss();
    setSaving(true);
    try {
      await updateSettings.mutateAsync({
        [SETTINGS_KEYS.taxEnabled]: String(taxEnabled),
        [SETTINGS_KEYS.taxRate]: taxRate || '0',
        [SETTINGS_KEYS.taxLabel]: taxLabel,
        [SETTINGS_KEYS.taxNumber]: taxNumber,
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
          <Icon as={Percent} size={18} className="text-primary" />
          <Text className="text-sm font-bold text-foreground">
            {t('settings.taxAndCompliance')}
          </Text>
        </View>

        {/* Tax Label Selector */}
        <View className="mb-4">
          <Text className="text-xs font-semibold text-foreground mb-2">
            {t('settings.taxLabel')}
          </Text>
          <View className="flex-row gap-2">
            {TAX_LABELS.map((label) => (
              <Pressable
                key={label}
                onPress={() => setTaxLabel(label)}
                className={cn(
                  'flex-1 items-center justify-center rounded-xl border py-2.5 active:scale-95 transition-all',
                  taxLabel === label
                    ? 'border-primary bg-primary/10'
                    : 'border-border bg-card'
                )}
              >
                <Text
                  className={cn(
                    'text-xs font-bold',
                    taxLabel === label ? 'text-primary' : 'text-muted-foreground'
                  )}
                >
                  {label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Enable Tax Switch */}
        <View
          className={cn(
            'rounded-2xl p-4 border transition-all',
            taxEnabled ? 'border-primary/30 bg-primary/5' : 'border-border bg-muted/40'
          )}
        >
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-3 flex-1 pr-2">
              <View
                className={cn(
                  'h-10 w-10 rounded-xl items-center justify-center',
                  taxEnabled ? 'bg-primary/15' : 'bg-muted'
                )}
              >
                <Icon
                  as={Percent}
                  size={18}
                  className={taxEnabled ? 'text-primary' : 'text-muted-foreground'}
                />
              </View>
              <View className="flex-1">
                <Text className="text-sm font-bold text-foreground">
                  {t('settings.enableTaxOnSales')}
                </Text>
                <Text className="text-xs text-muted-foreground mt-0.5">
                  {taxEnabled
                    ? t('settings.taxAppliedAuto')
                    : t('settings.taxCalculationDisabled')}
                </Text>
              </View>
            </View>
            <Switch value={taxEnabled} onValueChange={setTaxEnabled} />
          </View>

          {taxEnabled && (
            <View className="mt-4 pt-3.5 border-t border-primary/15 gap-3.5">
              <View>
                <Text className="text-xs font-semibold text-foreground mb-1.5">
                  {t('settings.defaultTaxRate')} (%)
                </Text>
                <Input
                  value={taxRate}
                  onChangeText={setTaxRate}
                  placeholder={t('settings.taxRatePlaceholder')}
                  keyboardType="decimal-pad"
                  className="rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm"
                />
              </View>

              <View>
                <Text className="text-xs font-semibold text-foreground mb-1.5">
                  {t('settings.taxRegistrationNumber')}
                </Text>
                <Input
                  value={taxNumber}
                  onChangeText={setTaxNumber}
                  placeholder="e.g. 29ABCDE1234F1Z5"
                  autoCapitalize="characters"
                  className="rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm font-mono"
                />
                <Text className="text-[10px] text-muted-foreground mt-1">
                  {t('settings.taxComplianceHint')}
                </Text>
              </View>
            </View>
          )}
        </View>
      </Card>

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
