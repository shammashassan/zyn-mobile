import * as React from 'react';
import { useState, useEffect } from 'react';
import { View, Pressable, Switch, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { ChevronLeft, Lock, Fingerprint, KeyRound, Trash2 } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { AlertModal, type AlertType } from '@/components/shared/alert-modal';
import { useAppLockStore } from '@/stores/appLockStore';
import { hasPinSet, clearPin, isBiometricAvailable } from '@/services/auth.service';
import { cn } from '@/lib/utils';
import { PageHeader } from '@/components/shared/page-header';
import { useTranslation } from '@/lib/i18n';

const GRACE_MINUTES_LIST = [0, 1, 5, 30];

export default function AppLockSettings() {
  const { t } = useTranslation();
  const { enabled, biometricEnabled, graceMinutes, setEnabled, setBiometricEnabled, setGraceMinutes } =
    useAppLockStore();
  const [pinConfigured, setPinConfigured] = useState(false);
  const [biometricSupported, setBiometricSupported] = useState(false);

  const [modalState, setModalState] = useState<{
    visible: boolean;
    title: string;
    message?: string;
    type?: AlertType;
    confirmText?: string;
    cancelText?: string;
    onConfirm: () => void;
  }>({ visible: false, title: '', onConfirm: () => {} });

  useEffect(() => {
    hasPinSet().then(setPinConfigured);
    isBiometricAvailable().then(setBiometricSupported);
  }, []);

  function getGraceLabel(minutes: number) {
    switch (minutes) {
      case 0:
        return t('security.graceImmediately');
      case 1:
        return t('security.grace1min');
      case 5:
        return t('security.grace5min');
      case 30:
        return t('security.grace30min');
      default:
        return t('security.graceMinutes', { minutes });
    }
  }

  async function toggleLock(value: boolean) {
    if (value && !pinConfigured) {
      router.push('/settings/set-pin');
      return;
    }
    if (!value) {
      setModalState({
        visible: true,
        title: t('security.disableLockTitle'),
        message: t('security.disableLockMsg'),
        type: 'danger',
        confirmText: t('security.disable'),
        cancelText: t('common.cancel'),
        onConfirm: () => {
          setEnabled(false);
          setModalState((prev) => ({ ...prev, visible: false }));
        },
      });
      return;
    }
    setEnabled(true);
  }

  function changePin() {
    router.push('/settings/set-pin');
  }

  function removePin() {
    setModalState({
      visible: true,
      title: t('security.removePinTitle'),
      message: t('security.removePinMsg'),
      type: 'danger',
      confirmText: t('security.remove'),
      cancelText: t('common.cancel'),
      onConfirm: async () => {
        await clearPin();
        setEnabled(false);
        setPinConfigured(false);
        setModalState((prev) => ({ ...prev, visible: false }));
      },
    });
  }

  return (
    <Screen>
      <PageHeader
        title={t('security.title')}
        subtitle={t('security.subtitle')}
        showBack
      />

      <ScrollView className="flex-1" contentContainerClassName="px-4 py-4">
        {/* Toggle App Lock Card */}
        <Card className="p-4 rounded-card bg-card border border-border mb-4 shadow-sm">
          <View className="flex-row items-center justify-between gap-2">
            <View className="flex-row items-center gap-3 flex-1">
              <View className="h-10 w-10 rounded-xl bg-primary/10 items-center justify-center shrink-0">
                <Icon as={Lock} size={20} className="text-primary" />
              </View>
              <View className="flex-1">
                <Text className="font-bold text-sm text-foreground" numberOfLines={2}>{t('security.enableAppLock')}</Text>
                <Text className="text-xs text-muted-foreground">{t('security.requirePinSub')}</Text>
              </View>
            </View>
            <Switch value={enabled} onValueChange={toggleLock} />
          </View>
        </Card>

        {enabled && (
          <>
            <Card className="p-4 rounded-card bg-card border border-border mb-4 shadow-sm">
              <Text className="text-xs font-semibold text-foreground mb-3">{t('security.pinManagement')}</Text>
              <View className="gap-2">
                <Pressable
                  onPress={changePin}
                  className="flex-row items-center justify-between py-2.5 px-3 rounded-xl bg-muted active:opacity-90"
                >
                  <View className="flex-row items-center gap-2.5">
                    <Icon as={KeyRound} size={16} className="text-primary" />
                    <Text className="font-bold text-xs text-foreground">{t('security.change4DigitPin')}</Text>
                  </View>
                  <Text className="text-xs font-bold text-primary">{t('security.changeArrow')}</Text>
                </Pressable>

                <Pressable
                  onPress={removePin}
                  className="flex-row items-center justify-between py-2.5 px-3 rounded-xl bg-destructive/10 active:opacity-90"
                >
                  <View className="flex-row items-center gap-2.5">
                    <Icon as={Trash2} size={16} className="text-destructive" />
                    <Text className="font-bold text-xs text-destructive">{t('security.removePinAndLock')}</Text>
                  </View>
                </Pressable>
              </View>
            </Card>

            {biometricSupported && (
              <Card className="p-4 rounded-card bg-card border border-border mb-4 shadow-sm">
                <View className="flex-row items-center justify-between gap-2">
                  <View className="flex-row items-center gap-3 flex-1">
                    <View className="h-10 w-10 rounded-xl bg-primary/10 items-center justify-center shrink-0">
                      <Icon as={Fingerprint} size={20} className="text-primary" />
                    </View>
                    <View className="flex-1">
                      <Text className="font-bold text-sm text-foreground" numberOfLines={2}>{t('security.biometricUnlock')}</Text>
                      <Text className="text-xs text-muted-foreground">{t('security.useBiometricsSub')}</Text>
                    </View>
                  </View>
                  <Switch value={biometricEnabled} onValueChange={setBiometricEnabled} />
                </View>
              </Card>
            )}

            <Card className="p-4 rounded-card bg-card border border-border mb-4 shadow-sm">
              <Text className="text-xs font-semibold text-foreground mb-3">
                {t('security.requireLockAfterInactivity')}
              </Text>
              <View className="flex-row gap-2">
                {GRACE_MINUTES_LIST.map((minutes) => (
                  <Pressable
                    key={minutes}
                    onPress={() => setGraceMinutes(minutes)}
                    className={cn( 'flex-1 items-center justify-center rounded-xl border py-2.5 px-1 active:opacity-90', graceMinutes === minutes ? 'border-primary bg-primary/10' : 'border-border bg-card', )}
                  >
                    <Text
                      className={cn( 'text-xs font-semibold text-center', graceMinutes === minutes ? 'text-primary' : 'text-muted-foreground', )}
                    >
                      {getGraceLabel(minutes)}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </Card>
          </>
        )}
      </ScrollView>

      <AlertModal
        visible={modalState.visible}
        title={modalState.title}
        message={modalState.message}
        type={modalState.type}
        confirmText={modalState.confirmText}
        cancelText={modalState.cancelText}
        onConfirm={modalState.onConfirm}
        onCancel={() => setModalState((prev) => ({ ...prev, visible: false }))}
      />
    </Screen>
  );
}
