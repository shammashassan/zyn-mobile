import * as React from 'react';
import { useState, useEffect } from 'react';
import { View, Pressable, Switch } from 'react-native';
import { router } from 'expo-router';
import { useColorScheme } from 'nativewind';
import { ChevronLeft } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Card } from '@/components/ui/card';
import { AlertModal, type AlertType } from '@/components/shared/alert-modal';
import { useAppLockStore } from '@/stores/appLockStore';
import { hasPinSet, clearPin, isBiometricAvailable } from '@/services/auth.service';
import { cn } from '@/lib/utils';

const GRACE_OPTIONS: { label: string; minutes: number }[] = [
  { label: 'Immediately', minutes: 0 },
  { label: '1 min', minutes: 1 },
  { label: '5 min', minutes: 5 },
  { label: '30 min', minutes: 30 },
];

export default function AppLockSettings() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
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

  async function toggleLock(value: boolean) {
    if (value && !pinConfigured) {
      router.push('/settings/set-pin');
      return;
    }
    if (!value) {
      setModalState({
        visible: true,
        title: 'Disable app lock?',
        message: 'Anyone with the phone will be able to open ZynMobile.',
        type: 'danger',
        confirmText: 'Disable',
        cancelText: 'Cancel',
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
      title: 'Remove PIN?',
      message: 'This will also disable app lock.',
      type: 'danger',
      confirmText: 'Remove',
      cancelText: 'Cancel',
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
      <View className="flex-row items-center px-4 pt-2 pb-2">
        <Pressable onPress={() => router.back()} className="p-2 -ml-2">
          <ChevronLeft size={22} color={isDark ? '#f8fafc' : '#0f172a'} />
        </Pressable>
        <Text className="text-lg font-semibold ml-1 text-neutral-900 dark:text-neutral-50">App Lock</Text>
      </View>

      <View className="px-4">
        <Card className="mb-4">
          <View className="flex-row items-center justify-between">
            <Text className="font-medium text-neutral-900 dark:text-neutral-50">Enable App Lock</Text>
            <Switch value={enabled} onValueChange={toggleLock} />
          </View>
        </Card>

        {enabled && (
          <>
            <Pressable onPress={changePin} className="mb-2">
              <Card className="flex-row items-center justify-between">
                <Text className="font-medium text-neutral-900 dark:text-neutral-50">Change PIN</Text>
                <Text className="text-primary dark:text-blue-400 text-sm font-semibold">Change →</Text>
              </Card>
            </Pressable>

            <Pressable onPress={removePin} className="mb-4">
              <Card className="flex-row items-center justify-between">
                <Text className="text-danger font-medium">Remove PIN</Text>
              </Card>
            </Pressable>

            {biometricSupported && (
              <Card className="mb-4">
                <View className="flex-row items-center justify-between">
                  <Text className="font-medium text-neutral-900 dark:text-neutral-50">Enable Biometric Unlock</Text>
                  <Switch value={biometricEnabled} onValueChange={setBiometricEnabled} />
                </View>
              </Card>
            )}

            <Text className="text-sm font-medium mb-2 text-neutral-700 dark:text-neutral-300">Require lock after</Text>
            <View className="flex-row gap-2 mb-4">
              {GRACE_OPTIONS.map((opt) => (
                <Pressable
                  key={opt.minutes}
                  onPress={() => setGraceMinutes(opt.minutes)}
                  className={cn(
                    'flex-1 items-center rounded-btn border py-2.5',
                    graceMinutes === opt.minutes
                      ? 'border-primary bg-primary-light dark:bg-primary-dark/20'
                      : 'border-border dark:border-border-dark bg-white dark:bg-surface-dark',
                  )}
                >
                  <Text className={cn('text-xs', graceMinutes === opt.minutes ? 'text-primary dark:text-blue-400 font-semibold' : 'text-neutral-700 dark:text-neutral-300')}>
                    {opt.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </>
        )}
      </View>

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
