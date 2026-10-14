import * as React from 'react';
import { useState } from 'react';
import { View, ScrollView, Pressable, Switch } from 'react-native';
import { router } from 'expo-router';
import {
  UserCheck,
  ShieldCheck,
  KeyRound,
  ChevronRight,
  Lock,
  Check,
} from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { PageHeader } from '@/components/shared/page-header';
import { OwnerPinModal } from '@/components/shared/owner-pin-modal';
import { AlertModal } from '@/components/shared/alert-modal';
import { useRoleStore } from '@/stores/roleStore';
import { hasPinSet } from '@/services/auth.service';
import { useSubscriptionStatus } from '@/hooks/useTrial';
import { useUiStore } from '@/stores/uiStore';
import { useTranslation } from '@/lib/i18n';
import { cn } from '@/lib/utils';

export default function CashierSecurityScreen() {
  const { t } = useTranslation();
  const showToast = useUiStore((s) => s.showToast);
  const { isCashierMode, setCashierMode } = useRoleStore();
  const { data: subStatus } = useSubscriptionStatus();

  const [showCashierPinModal, setShowCashierPinModal] = useState(false);
  const [showPinRequiredModal, setShowPinRequiredModal] = useState(false);
  const [hasOwnerPin, setHasOwnerPin] = useState(false);

  React.useEffect(() => {
    hasPinSet().then(setHasOwnerPin);
  }, []);

  async function handleToggleCashierMode(value: boolean) {
    if (value) {
      const hasPin = await hasPinSet();
      if (!hasPin) {
        setShowPinRequiredModal(true);
        return;
      }
      setCashierMode(true);
      showToast(t('settings.cashierModeActiveBadge'), 'success');
    } else {
      setShowCashierPinModal(true);
    }
  }

  return (
    <Screen>
      <PageHeader
        title={t('settings.cashierMode')}
        subtitle={t('settings.cashierModeSub')}
        showBack
      />

      <ScrollView
        className="flex-1 px-4"
        contentContainerStyle={{ paddingBottom: 60 }}
      >
        {/* Terminal Access Control Card */}
        <Card className="p-4 rounded-card bg-card border border-border mt-1 mb-4 shadow-sm">
          <View className="flex-row items-center justify-between mb-2">
            <View className="flex-row items-center gap-2">
              <Icon as={ShieldCheck} size={18} className="text-primary" />
              <Text className="text-sm font-bold text-foreground">
                {t('settings.terminalAccessControl')}
              </Text>
            </View>
            <View
              className={cn(
                'px-2 py-0.5 rounded-full border',
                isCashierMode
                  ? 'bg-amber-500/10 border-amber-500/30'
                  : 'bg-emerald-500/10 border-emerald-500/30'
              )}
            >
              <Text
                className={cn(
                  'text-[10px] font-extrabold font-mono',
                  isCashierMode
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                )}
              >
                {isCashierMode ? t('settings.cashierLockedBadge') : t('settings.ownerModeBadge')}
              </Text>
            </View>
          </View>

          <Text className="text-xs text-muted-foreground mb-3.5 leading-relaxed">
            {t('settings.terminalAccessControlDesc')}
          </Text>

          {/* Clean Toggle Switch Box */}
          <View
            className={cn(
              'rounded-2xl p-3.5 border transition-all flex-row items-center justify-between',
              isCashierMode
                ? 'border-amber-500/30 bg-amber-500/5'
                : 'border-border bg-muted/30'
            )}
          >
            <View className="flex-row items-center gap-3 flex-1 pr-2">
              <View
                className={cn(
                  'h-10 w-10 rounded-xl items-center justify-center shrink-0',
                  isCashierMode ? 'bg-amber-500/15' : 'bg-muted'
                )}
              >
                <Icon
                  as={isCashierMode ? Lock : UserCheck}
                  size={18}
                  className={
                    isCashierMode
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-muted-foreground'
                  }
                />
              </View>
              <View className="flex-1">
                <Text className="font-bold text-sm text-foreground">
                  {isCashierMode ? t('settings.cashierModeActiveBadge') : t('settings.enableCashierMode')}
                </Text>
                <Text className="text-xs text-muted-foreground mt-0.5" numberOfLines={1}>
                  {isCashierMode
                    ? t('settings.cashierModeActiveHint')
                    : t('settings.cashierModeInactiveHint')}
                </Text>
              </View>
            </View>
            <Switch
              value={isCashierMode}
              onValueChange={handleToggleCashierMode}
              trackColor={{ false: '#767577', true: '#f59e0b' }}
            />
          </View>

          {/* Permissions Breakdown */}
          <View className="mt-4 pt-3.5 border-t border-border/60">
            <Text className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2.5">
              {t('settings.permissionsBreakdown')}
            </Text>

            <View className="gap-2.5">
              <View className="flex-row items-start gap-2.5">
                <View className="h-5 w-5 rounded-full bg-emerald-500/15 items-center justify-center shrink-0 mt-0.5">
                  <Icon
                    as={Check}
                    size={12}
                    className="text-emerald-600 dark:text-emerald-400"
                    strokeWidth={2.5}
                  />
                </View>
                <Text className="text-xs text-muted-foreground leading-relaxed flex-1">
                  <Text className="font-semibold text-foreground">{t('settings.allowedLabel')}: </Text>
                  {t('settings.permAllowedDesc')}
                </Text>
              </View>

              <View className="flex-row items-start gap-2.5">
                <View className="h-5 w-5 rounded-full bg-destructive/15 items-center justify-center shrink-0 mt-0.5">
                  <Icon as={Lock} size={11} className="text-destructive" strokeWidth={2.5} />
                </View>
                <Text className="text-xs text-muted-foreground leading-relaxed flex-1">
                  <Text className="font-semibold text-foreground">{t('settings.protectedLabel')}: </Text>
                  {t('settings.permProtectedReports')}
                </Text>
              </View>

              <View className="flex-row items-start gap-2.5">
                <View className="h-5 w-5 rounded-full bg-destructive/15 items-center justify-center shrink-0 mt-0.5">
                  <Icon as={Lock} size={11} className="text-destructive" strokeWidth={2.5} />
                </View>
                <Text className="text-xs text-muted-foreground leading-relaxed flex-1">
                  <Text className="font-semibold text-foreground">{t('settings.restrictedLabel')}: </Text>
                  {t('settings.permRestrictedStock')}
                </Text>
              </View>
            </View>
          </View>
        </Card>

        {/* Card 2: Owner Security PIN */}
        <Card className="p-4 rounded-card bg-card border border-border mb-4 shadow-sm">
          <View className="flex-row items-center justify-between mb-2">
            <View className="flex-row items-center gap-2">
              <Icon as={KeyRound} size={18} className="text-primary" />
              <Text className="text-sm font-bold text-foreground">
                {t('settings.ownerSecurityPin')}
              </Text>
            </View>
            <View
              className={cn(
                'px-2 py-0.5 rounded-full border',
                subStatus?.isSubscription
                  ? 'bg-emerald-500/10 border-emerald-500/30'
                  : hasOwnerPin
                  ? 'bg-emerald-500/10 border-emerald-500/30'
                  : 'bg-amber-500/10 border-amber-500/30'
              )}
            >
              <Text
                className={cn(
                  'text-[10px] font-extrabold font-mono',
                  subStatus?.isSubscription
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : hasOwnerPin
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-amber-600 dark:text-amber-400'
                )}
              >
                {subStatus?.isSubscription
                  ? t('settings.cloudManagedBadge')
                  : hasOwnerPin
                  ? t('settings.pinActiveBadge')
                  : t('settings.notConfiguredBadge')}
              </Text>
            </View>
          </View>

          <Text className="text-xs text-muted-foreground mb-3 leading-relaxed">
            {t('settings.ownerSecurityPinDesc')}
          </Text>

          {subStatus?.isSubscription ? (
            <View className="flex-row items-center gap-3 p-3 rounded-xl bg-muted/30 border border-border/60">
              <View className="h-8 w-8 rounded-lg bg-emerald-500/10 items-center justify-center shrink-0">
                <Icon as={ShieldCheck} size={16} className="text-emerald-600 dark:text-emerald-400" />
              </View>
              <View className="flex-1">
                <Text className="text-xs font-bold text-foreground">
                  {t('settings.centrallyAdministered')}
                </Text>
                <Text className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">
                  {t('settings.cloudPinNotice')}
                </Text>
              </View>
            </View>
          ) : (
            <Pressable
              onPress={() => router.push('/settings/set-pin')}
              className="active:opacity-95"
            >
              <View className="flex-row items-center justify-between p-3 rounded-xl bg-muted/30 border border-border/70">
                <View className="flex-row items-center gap-3 flex-1 pr-2">
                  <View className="h-8 w-8 rounded-lg bg-primary/10 items-center justify-center shrink-0">
                    <Icon as={KeyRound} size={16} className="text-primary" />
                  </View>
                  <View className="flex-1">
                    <Text className="font-bold text-xs text-foreground">
                      {hasOwnerPin
                        ? t('settings.changeOwnerPin')
                        : t('settings.setOwnerPin')}
                    </Text>
                    <Text className="text-[11px] text-muted-foreground mt-0.5" numberOfLines={1}>
                      {hasOwnerPin
                        ? t('settings.changeOwnerPinHint')
                        : t('settings.setOwnerPinHint')}
                    </Text>
                  </View>
                </View>
                <Icon as={ChevronRight} size={16} className="text-muted-foreground" />
              </View>
            </Pressable>
          )}
        </Card>

        {/* Bottom Notice: Remote Dashboard Enforcement (matching backup.tsx warning description pattern) */}
        <View className="flex-row items-start gap-2.5 p-3.5 rounded-2xl bg-muted/40 border border-border mb-3">
          <Icon as={ShieldCheck} size={18} className="text-primary mt-0.5 shrink-0" />
          <Text className="text-muted-foreground text-xs leading-relaxed flex-1">
            <Text className="font-semibold text-foreground">{t('settings.remoteEnforcementLabel')}: </Text>
            {t('settings.remoteEnforcementNotice')}
          </Text>
        </View>

        {/* Owner PIN Verification Modal to exit Cashier Mode */}
        <OwnerPinModal
          visible={showCashierPinModal}
          onSuccess={() => {
            setShowCashierPinModal(false);
            setCashierMode(false);
            showToast(t('settings.ownerModeUnlocked'), 'success');
          }}
          onClose={() => setShowCashierPinModal(false)}
          title={t('settings.disableCashierMode')}
          subtitle={t('settings.enterOwnerPinToDisable')}
        />

        {/* PIN Required Alert */}
        <AlertModal
          visible={showPinRequiredModal}
          title={t('settings.pinRequiredTitle')}
          message={t('settings.pinRequiredMessage')}
          type="warning"
          confirmText={t('settings.setupPinNow')}
          cancelText={t('common.cancel')}
          onConfirm={() => {
            setShowPinRequiredModal(false);
            router.push('/settings/set-pin');
          }}
          onCancel={() => setShowPinRequiredModal(false)}
        />
      </ScrollView>
    </Screen>
  );
}
