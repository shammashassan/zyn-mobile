import * as React from 'react';
import { View, ScrollView, Pressable, Image } from 'react-native';
import { router } from 'expo-router';
import {
  Building2,
  Percent,
  Receipt,
  QrCode,
  Layers,
  UserCheck,
  Printer,
  Database,
  Palette,
  ChevronRight,
  ShieldCheck,
  Clock,
  ArrowUpRight,
  LogOut,
} from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { PageHeader } from '@/components/shared/page-header';
import { useSettings } from '@/hooks/useSettings';
import { SETTINGS_KEYS } from '@/repositories/settings.repo';
import { useTrialStatus } from '@/hooks/useTrial';
import { useRoleStore } from '@/stores/roleStore';
import { useTranslation } from '@/lib/i18n';
import { cn } from '@/lib/utils';

export default function SettingsHubScreen() {
  const { data: settings } = useSettings();
  const { data: trial } = useTrialStatus();
  const { isCashierMode } = useRoleStore();
  const { t } = useTranslation();

  const businessName = settings?.[SETTINGS_KEYS.businessName] || '';
  const logoUri = settings?.[SETTINGS_KEYS.logoPath] || null;
  const counterSetting = settings?.[SETTINGS_KEYS.counterNumber];
  const counterNumber = counterSetting ? parseInt(counterSetting, 10) : 0;

  const isConnected = trial?.isActivated && trial?.isSubscription;

  return (
    <Screen>
      <PageHeader
        title={t('settings.settings')}
        subtitle={t('settings.settingsSubtitle')}
        showBack
      />

      <ScrollView
        className="flex-1 px-4"
        contentContainerStyle={{ paddingBottom: 60 }}
        showsVerticalScrollIndicator={false}
      >
        {/* ── 1. Top Profile / Account Hero Card ── */}
        <Pressable
          onPress={() => router.push('/settings/account')}
          className="mt-1 mb-5 active:opacity-95"
        >
          {isConnected ? (
            <Card className="p-4 rounded-card bg-primary/5 border border-primary/20 flex-row items-center justify-between shadow-sm">
              <View className="flex-row items-center gap-3.5 flex-1 pr-2">
                {logoUri ? (
                  <Image
                    source={{ uri: logoUri }}
                    className="w-12 h-12 rounded-xl bg-muted border border-border"
                  />
                ) : (
                  <View className="w-12 h-12 rounded-xl bg-primary/15 border border-primary/30 items-center justify-center">
                    <Text className="text-lg font-black text-primary">
                      {businessName ? businessName[0]?.toUpperCase() : 'Z'}
                    </Text>
                  </View>
                )}

                <View className="flex-1">
                  <View className="flex-row items-center gap-2 flex-wrap">
                    <Text className="text-sm font-bold text-foreground" numberOfLines={1}>
                      {trial?.customerName || businessName || t('settings.businessIdentity')}
                    </Text>
                    <View className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30">
                      <Text className="text-[10px] font-black text-emerald-600 dark:text-emerald-400">
                        {t('settings.cloudActive')}
                      </Text>
                    </View>
                  </View>

                  <Text className="text-xs text-muted-foreground mt-0.5" numberOfLines={1}>
                    {trial?.planName || t('trial.storeSubscription')} • {(trial?.interval || 'Active').toUpperCase()}
                  </Text>

                  <View className="flex-row items-center gap-1.5 mt-1 flex-wrap">
                    <Text className="text-[11px] font-mono font-bold text-primary">
                      {counterNumber > 0
                        ? t('settings.counterNum', { num: counterNumber })
                        : t('settings.defaultRegister')}
                    </Text>
                    <Text className="text-[11px] text-muted-foreground">•</Text>
                    <Text className="text-[11px] font-mono text-muted-foreground">
                      UUID: {trial?.deviceId}
                    </Text>
                  </View>
                </View>
              </View>

              <Icon as={ChevronRight} size={18} className="text-muted-foreground" />
            </Card>
          ) : (
            <Card className="p-4 rounded-card bg-card border border-border flex-row items-center justify-between shadow-sm">
              <View className="flex-row items-center gap-3.5 flex-1 pr-2">
                <View className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-500/30 items-center justify-center">
                  <Icon as={Clock} size={20} className="text-amber-600 dark:text-amber-400" />
                </View>
                <View className="flex-1">
                  <View className="flex-row items-center gap-2">
                    <Text className="text-sm font-bold text-foreground">
                      {t('trial.offlineTrialTitle')}
                    </Text>
                    <View className="px-2 py-0.5 rounded-full bg-amber-500/20">
                      <Text className="text-[10px] font-extrabold text-amber-700 dark:text-amber-300">
                        {t('settings.daysLeftCount', { days: trial?.daysRemaining ?? 10 })}
                      </Text>
                    </View>
                  </View>
                  <Text className="text-xs text-muted-foreground mt-0.5">
                    {t('trial.linkStoreHint')}
                  </Text>
                </View>
              </View>

              <View className="h-8 px-2.5 rounded-xl bg-primary flex-row items-center justify-center gap-1 shadow-sm">
                <Text className="text-xs font-bold text-primary-foreground">
                  {t('settings.linkStore')}
                </Text>
                <Icon as={ArrowUpRight} size={13} className="text-primary-foreground" />
              </View>
            </Card>
          )}
        </Pressable>

        {/* ── 2. Store & Invoicing Group ── */}
        <Text className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground mb-2 px-1">
          {t('settings.groupStoreInvoicing')}
        </Text>

        <View className="gap-2.5 mb-5">
          <SettingsTile
            icon={Building2}
            title={t('settings.businessIdentity')}
            subtitle={businessName || t('settings.businessSubtitle')}
            onPress={() => router.push('/settings/business')}
          />
          <SettingsTile
            icon={Percent}
            title={t('settings.taxAndCompliance')}
            subtitle={t('settings.taxSubtitle')}
            onPress={() => router.push('/settings/tax')}
          />
          <SettingsTile
            icon={Receipt}
            title={t('settings.receiptCustomization')}
            subtitle={t('settings.receiptSubtitle')}
            onPress={() => router.push('/settings/receipt')}
          />
          <SettingsTile
            icon={QrCode}
            title={t('settings.paymentQr')}
            subtitle={t('settings.paymentQrSubtitle')}
            onPress={() => router.push('/settings/payment-qr')}
          />
        </View>

        {/* ── 3. Terminal & Security Group ── */}
        <Text className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground mb-2 px-1">
          {t('settings.groupTerminalSecurity')}
        </Text>

        <View className="gap-2.5 mb-5">
          <SettingsTile
            icon={Layers}
            title={t('settings.counterRegister')}
            subtitle={
              counterNumber > 0
                ? t('settings.counterSubtitleAssigned', { num: counterNumber })
                : t('settings.counterSubtitleDefault')
            }
            badge={
              counterNumber > 0
                ? t('settings.counterNum', { num: counterNumber })
                : t('settings.singleRegisterBadge')
            }
            badgeVariant="primary"
            onPress={() => router.push('/settings/counter')}
          />
          <SettingsTile
            icon={UserCheck}
            title={t('settings.cashierMode')}
            subtitle={t('settings.cashierModeSubtitle')}
            badge={
              isCashierMode
                ? t('settings.cashierLockedBadge')
                : t('settings.ownerModeBadge')
            }
            badgeVariant={isCashierMode ? 'amber' : 'emerald'}
            onPress={() => router.push('/settings/cashier-security')}
          />
        </View>

        {/* ── 4. Hardware & System Group ── */}
        <Text className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground mb-2 px-1">
          {t('settings.groupHardwareSystem')}
        </Text>

        <View className="gap-2.5 mb-5">
          <SettingsTile
            icon={Printer}
            title={t('settings.thermalPrinter')}
            subtitle={t('settings.bluetoothPrinterSub')}
            onPress={() => router.push('/settings/printer')}
          />
          <SettingsTile
            icon={Database}
            title={t('settings.dataBackup')}
            subtitle={t('settings.exportJsonSub')}
            onPress={() => router.push('/settings/backup')}
          />
        </View>

        {/* ── 5. App Preferences Group ── */}
        <Text className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground mb-2 px-1">
          {t('settings.groupAppPreferences')}
        </Text>

        <View className="gap-2.5 mb-5">
          <SettingsTile
            icon={Palette}
            title={t('settings.appearance')}
            subtitle={t('settings.appearanceSubtitle')}
            onPress={() => router.push('/settings/appearance')}
          />
        </View>

        {/* ── 6. Account & Workspace Sign Out ── */}
        <View className="mt-1 mb-8">
          <Pressable
            onPress={() => router.push('/settings/account')}
            className={cn(
              'w-full flex-row items-center justify-center gap-2 p-3.5 rounded-2xl border active:scale-[0.98]',
              isConnected
                ? 'border-destructive/30 bg-destructive/5'
                : 'border-primary/30 bg-primary/5'
            )}
          >
            <Icon
              as={isConnected ? LogOut : ArrowUpRight}
              size={16}
              className={isConnected ? 'text-destructive' : 'text-primary'}
            />
            <Text
              className={cn(
                'text-xs font-bold',
                isConnected ? 'text-destructive' : 'text-primary'
              )}
            >
              {isConnected
                ? t('settings.signOutWorkspace')
                : t('settings.linkStoreAccount')}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </Screen>
  );
}

interface SettingsTileProps {
  icon: any;
  title: string;
  subtitle: string;
  badge?: string;
  badgeVariant?: 'primary' | 'amber' | 'emerald';
  onPress: () => void;
}

function SettingsTile({
  icon: IconComp,
  title,
  subtitle,
  badge,
  badgeVariant = 'primary',
  onPress,
}: SettingsTileProps) {
  return (
    <Pressable onPress={onPress} className="active:opacity-95">
      <Card className="p-4 rounded-card bg-card border border-border flex-row items-center justify-between shadow-sm">
        <View className="flex-row items-center gap-3.5 flex-1 pr-3">
          <View className="h-10 w-10 rounded-xl bg-primary/10 items-center justify-center">
            <Icon as={IconComp} size={20} className="text-primary" />
          </View>
          <View className="flex-1">
            <Text className="font-bold text-sm text-foreground">{title}</Text>
            <Text className="text-xs text-muted-foreground mt-0.5" numberOfLines={1}>
              {subtitle}
            </Text>
          </View>
        </View>

        <View className="flex-row items-center gap-2">
          {badge && (
            <View
              className={cn(
                'px-2 py-0.5 rounded-full border',
                badgeVariant === 'amber' && 'bg-amber-500/10 border-amber-500/30',
                badgeVariant === 'emerald' && 'bg-emerald-500/10 border-emerald-500/30',
                badgeVariant === 'primary' && 'bg-primary/10 border-primary/30'
              )}
            >
              <Text
                className={cn(
                  'text-[10px] font-extrabold font-mono',
                  badgeVariant === 'amber' && 'text-amber-600 dark:text-amber-400',
                  badgeVariant === 'emerald' && 'text-emerald-600 dark:text-emerald-400',
                  badgeVariant === 'primary' && 'text-primary'
                )}
              >
                {badge}
              </Text>
            </View>
          )}
          <Icon as={ChevronRight} size={18} className="text-muted-foreground" />
        </View>
      </Card>
    </Pressable>
  );
}
