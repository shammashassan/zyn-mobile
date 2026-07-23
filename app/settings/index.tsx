import * as React from 'react';
import { useState } from 'react';
import { View, ScrollView, Pressable, Switch } from 'react-native';
import { router } from 'expo-router';
import { useColorScheme } from 'nativewind';
import { ChevronLeft, Printer, Lock, Database, Sun, Moon, Monitor } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useSettings, useUpdateSettings } from '@/hooks/useSettings';
import { SETTINGS_KEYS, type SettingsMap } from '@/repositories/settings.repo';
import { CURRENCIES } from '@/stores/onboardingStore';
import { useThemeStore } from '@/stores/themeStore';
import { useUiStore } from '@/stores/uiStore';
import { cn } from '@/lib/utils';

export default function SettingsScreen() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { data: settings, isLoading } = useSettings();

  return (
    <Screen>
      <View className="flex-row items-center px-4 pt-2 pb-2">
        <Pressable onPress={() => router.back()} className="p-2 -ml-2">
          <ChevronLeft size={22} color={isDark ? '#f8fafc' : '#0f172a'} />
        </Pressable>
        <Text className="text-lg font-semibold ml-1">Business Profile</Text>
      </View>

      {!isLoading && <BusinessProfileForm key="loaded" initial={settings ?? {}} />}
    </Screen>
  );
}

function BusinessProfileForm({ initial }: { initial: SettingsMap }) {
  const updateSettings = useUpdateSettings();
  const showToast = useUiStore((s) => s.showToast);
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';

  const [businessName, setBusinessName] = useState(initial[SETTINGS_KEYS.businessName] ?? '');
  const [phone, setPhone] = useState(initial[SETTINGS_KEYS.phone] ?? '');
  const [address, setAddress] = useState(initial[SETTINGS_KEYS.address] ?? '');
  const [currencyCode, setCurrencyCode] = useState(initial[SETTINGS_KEYS.businessCurrency] ?? 'INR');
  const [currencySymbol, setCurrencySymbol] = useState(initial[SETTINGS_KEYS.currencySymbol] ?? '₹');
  const [taxEnabled, setTaxEnabled] = useState(initial[SETTINGS_KEYS.taxEnabled] === 'true');
  const [taxRate, setTaxRate] = useState(initial[SETTINGS_KEYS.taxRate] ?? '');
  const [receiptFooter, setReceiptFooter] = useState(initial[SETTINGS_KEYS.receiptFooter] ?? '');
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      await updateSettings.mutateAsync({
        [SETTINGS_KEYS.businessName]: businessName,
        [SETTINGS_KEYS.phone]: phone,
        [SETTINGS_KEYS.address]: address,
        [SETTINGS_KEYS.businessCurrency]: currencyCode,
        [SETTINGS_KEYS.currencySymbol]: currencySymbol,
        [SETTINGS_KEYS.taxEnabled]: String(taxEnabled),
        [SETTINGS_KEYS.taxRate]: taxRate || '0',
        [SETTINGS_KEYS.receiptFooter]: receiptFooter,
      });
      showToast('Business profile updated', 'success');
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScrollView className="flex-1 px-4" keyboardShouldPersistTaps="handled" contentContainerClassName="pb-8">
        <Text className="text-sm font-medium mb-2 text-neutral-700 dark:text-neutral-300">Business Name</Text>
        <Input value={businessName} onChangeText={setBusinessName} className="mb-4" />

        <Text className="text-sm font-medium mb-2 text-neutral-700 dark:text-neutral-300">Phone</Text>
        <Input value={phone} onChangeText={setPhone} keyboardType="phone-pad" className="mb-4" />

        <Text className="text-sm font-medium mb-2 text-neutral-700 dark:text-neutral-300">Address</Text>
        <Input value={address} onChangeText={setAddress} className="mb-4" />

        <Text className="text-sm font-medium mb-2 text-neutral-700 dark:text-neutral-300">Currency</Text>
        <View className="flex-row flex-wrap gap-2 mb-4">
          {CURRENCIES.map((c) => (
            <Pressable
              key={c.code}
              onPress={() => {
                setCurrencyCode(c.code);
                setCurrencySymbol(c.symbol);
              }}
              className={cn(
                'rounded-full border px-3 py-2',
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

        <View className="flex-row items-center justify-between mb-4">
          <Text className="text-base font-medium">Enable tax on sales</Text>
          <Switch value={taxEnabled} onValueChange={setTaxEnabled} />
        </View>

        {taxEnabled && (
          <>
            <Text className="text-sm font-medium mb-2 text-neutral-700 dark:text-neutral-300">Default tax rate (%)</Text>
            <Input value={taxRate} onChangeText={setTaxRate} keyboardType="decimal-pad" className="mb-4" />
          </>
        )}

        <Text className="text-sm font-medium mb-2 text-neutral-700 dark:text-neutral-300">Receipt footer</Text>
        <Input value={receiptFooter} onChangeText={setReceiptFooter} className="mb-6" />

        <Button onPress={save} loading={saving} className="mb-3">
          <Text>Save Changes</Text>
        </Button>

        <Pressable
          onPress={() => router.push('/settings/printer')}
          className="flex-row items-center justify-between rounded-card border border-border dark:border-border-dark bg-white dark:bg-surface-dark px-4 py-4 mb-2"
        >
          <View className="flex-row items-center gap-3">
            <Printer size={18} color={isDark ? '#60a5fa' : '#2563eb'} />
            <Text className="font-medium">Printer Setup</Text>
          </View>
          <Text className="text-primary dark:text-blue-400 text-sm font-semibold">Manage →</Text>
        </Pressable>

        <Pressable
          onPress={() => router.push('/settings/app-lock')}
          className="flex-row items-center justify-between rounded-card border border-border dark:border-border-dark bg-white dark:bg-surface-dark px-4 py-4 mb-2"
        >
          <View className="flex-row items-center gap-3">
            <Lock size={18} color={isDark ? '#60a5fa' : '#2563eb'} />
            <Text className="font-medium">App Lock</Text>
          </View>
          <Text className="text-primary dark:text-blue-400 text-sm font-semibold">Manage →</Text>
        </Pressable>

        <Pressable
          onPress={() => router.push('/settings/backup')}
          className="flex-row items-center justify-between rounded-card border border-border dark:border-border-dark bg-white dark:bg-surface-dark px-4 py-4 mb-2"
        >
          <View className="flex-row items-center gap-3">
            <Database size={18} color={isDark ? '#60a5fa' : '#2563eb'} />
            <Text className="font-medium">Backup & Restore</Text>
          </View>
          <Text className="text-primary dark:text-blue-400 text-sm font-semibold">Manage →</Text>
        </Pressable>

        <ThemePicker />

        <View className="opacity-50 mt-4">
          <Text className="text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">Coming later</Text>
          <Text className="text-sm text-neutral-500 dark:text-neutral-400">
            Barcode scanning in POS &amp; product form (Phase 4, in progress) · Full reports module (Phase 4)
          </Text>
        </View>
    </ScrollView>
  );
}

function ThemePicker() {
  const { mode, setMode } = useThemeStore();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';

  const OPTIONS: { key: typeof mode; label: string; icon: React.ReactNode }[] = [
    { key: 'light', label: 'Light', icon: <Sun size={14} color={mode === 'light' ? (isDark ? '#60a5fa' : '#2563eb') : '#64748b'} /> },
    { key: 'dark', label: 'Dark', icon: <Moon size={14} color={mode === 'dark' ? (isDark ? '#60a5fa' : '#2563eb') : '#64748b'} /> },
    { key: 'system', label: 'System', icon: <Monitor size={14} color={mode === 'system' ? (isDark ? '#60a5fa' : '#2563eb') : '#64748b'} /> },
  ];
  return (
    <View className="rounded-card border border-border dark:border-border-dark bg-white dark:bg-surface-dark px-4 py-4">
      <Text className="font-medium mb-3">Appearance</Text>
      <View className="flex-row gap-2">
        {OPTIONS.map((opt) => (
          <Pressable
            key={opt.key}
            onPress={() => setMode(opt.key)}
            className={cn(
              'flex-1 flex-row items-center justify-center gap-1.5 rounded-btn border py-2.5',
              mode === opt.key
                ? 'border-primary bg-primary-light dark:bg-primary-dark/20'
                : 'border-border dark:border-border-dark bg-white dark:bg-surface-dark',
            )}
          >
            {opt.icon}
            <Text className={cn('text-xs', mode === opt.key ? 'text-primary dark:text-blue-400 font-semibold' : 'text-neutral-700 dark:text-neutral-300')}>{opt.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
