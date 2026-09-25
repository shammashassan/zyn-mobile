import * as React from 'react';
import { useState, useEffect, useCallback } from 'react';
import { Modal, View, Pressable } from 'react-native';
import { ShieldCheck, Fingerprint, X, Delete } from 'lucide-react-native';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { hasPinSet, verifyPin, isBiometricAvailable, attemptBiometric } from '@/services/auth.service';
import { useRoleStore } from '@/stores/roleStore';
import { useTranslation } from '@/lib/i18n';
import { router } from 'expo-router';

export interface OwnerPinModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
  title?: string;
  subtitle?: string;
}

export function OwnerPinModal(props: OwnerPinModalProps) {
  if (!props.visible) return null;
  return <OwnerPinModalContent {...props} />;
}

function OwnerPinModalContent({
  visible,
  onClose,
  onSuccess,
  title,
  subtitle,
}: OwnerPinModalProps) {
  const { t } = useTranslation();
  const unlockOwnerSession = useRoleStore((s) => s.unlockOwnerSession);

  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pinSet, setPinSet] = useState<boolean>(true);
  const [biometricSupported, setBiometricSupported] = useState<boolean>(false);

  const handleBiometric = useCallback(async () => {
    try {
      const ok = await attemptBiometric();
      if (ok) {
        unlockOwnerSession();
        onSuccess();
        onClose();
      }
    } catch {
      // User cancelled biometric prompt
    }
  }, [onClose, onSuccess, unlockOwnerSession]);

  useEffect(() => {
    hasPinSet().then(setPinSet);
    isBiometricAvailable().then(setBiometricSupported);
  }, []);

  async function handleVerify(pinValue: string) {
    if (pinValue.length < 4) return;
    setError(null);
    try {
      const isValid = await verifyPin(pinValue);
      if (isValid) {
        unlockOwnerSession();
        onSuccess();
        onClose();
      } else {
        setError(t('settings.pinIncorrect'));
        setPin('');
      }
    } catch {
      setError(t('settings.pinIncorrect'));
      setPin('');
    }
  }

  function handlePressDigit(digit: string) {
    if (pin.length >= 4) return;
    const nextPin = pin + digit;
    setPin(nextPin);
    setError(null);
    if (nextPin.length === 4) {
      handleVerify(nextPin);
    }
  }

  function handleBackspace() {
    if (pin.length > 0) {
      setPin(pin.slice(0, -1));
      setError(null);
    }
  }

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 items-center justify-center bg-black/60 px-6">
        <View className="w-full max-w-xs rounded-3xl border border-border bg-card p-5 shadow-2xl">
          {/* Header */}
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-row items-center gap-2.5 flex-1 pr-2">
              <View className="h-9 w-9 rounded-xl bg-primary/10 items-center justify-center">
                <Icon as={ShieldCheck} size={20} className="text-primary" />
              </View>
              <View className="flex-1">
                <Text className="font-bold text-sm text-foreground" numberOfLines={1}>
                  {title || t('settings.enterOwnerPin')}
                </Text>
                <Text className="text-[11px] text-muted-foreground" numberOfLines={1}>
                  {subtitle || t('settings.cashierModeSub')}
                </Text>
              </View>
            </View>
            <Pressable onPress={onClose} className="p-1 rounded-full active:bg-muted/40">
              <Icon as={X} size={18} className="text-muted-foreground" />
            </Pressable>
          </View>

          {!pinSet ? (
            <View className="items-center py-4">
              <Text className="text-xs text-center text-muted-foreground mb-4">
                {t('settings.ownerPinRequired')}
              </Text>
              <Button
                onPress={() => {
                  onClose();
                  router.push('/settings/set-pin');
                }}
                className="w-full rounded-2xl bg-primary h-11"
              >
                <Text className="font-semibold text-primary-foreground text-xs">
                  {t('settings.manageAppSecurity')}
                </Text>
              </Button>
            </View>
          ) : (
            <View className="items-center">
              {/* PIN Indicator Dots */}
              <View className="flex-row gap-3 my-3">
                {[0, 1, 2, 3].map((idx) => {
                  const filled = pin.length > idx;
                  return (
                    <View
                      key={idx}
                      className={`h-11 w-11 rounded-2xl border items-center justify-center transition-all ${
                        filled
                          ? 'border-primary bg-primary/15'
                          : error
                            ? 'border-destructive bg-destructive/10'
                            : 'border-border bg-muted/20'
                      }`}
                    >
                      {filled && (
                        <View className="h-3.5 w-3.5 rounded-full bg-primary" />
                      )}
                    </View>
                  );
                })}
              </View>

              {error && (
                <Text className="text-[11px] font-semibold text-destructive mb-2 text-center">
                  {error}
                </Text>
              )}

              {/* On-Screen Keypad Grid (3x4) */}
              <View className="w-full gap-2 mt-1">
                {[
                  ['1', '2', '3'],
                  ['4', '5', '6'],
                  ['7', '8', '9'],
                ].map((row, rowIdx) => (
                  <View key={rowIdx} className="flex-row justify-between gap-2">
                    {row.map((digit) => (
                      <Pressable
                        key={digit}
                        onPress={() => handlePressDigit(digit)}
                        className="flex-1 h-12 rounded-2xl bg-muted/30 border border-border/60 items-center justify-center active:scale-95 active:bg-primary/10"
                      >
                        <Text className="text-xl font-bold text-foreground">
                          {digit}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                ))}

                {/* Bottom Row: Biometrics, 0, Backspace */}
                <View className="flex-row justify-between gap-2">
                  {biometricSupported ? (
                    <Pressable
                      onPress={handleBiometric}
                      className="flex-1 h-12 rounded-2xl bg-primary/10 border border-primary/30 items-center justify-center active:scale-95"
                      accessibilityLabel={t('settings.unlockWithBiometrics')}
                    >
                      <Icon as={Fingerprint} size={20} className="text-primary" />
                    </Pressable>
                  ) : (
                    <View className="flex-1 h-12" />
                  )}

                  <Pressable
                    onPress={() => handlePressDigit('0')}
                    className="flex-1 h-12 rounded-2xl bg-muted/30 border border-border/60 items-center justify-center active:scale-95 active:bg-primary/10"
                  >
                    <Text className="text-xl font-bold text-foreground">0</Text>
                  </Pressable>

                  <Pressable
                    onPress={handleBackspace}
                    className="flex-1 h-12 rounded-2xl bg-muted/30 border border-border/60 items-center justify-center active:scale-95 active:bg-destructive/10"
                    accessibilityLabel={t('common.backspace')}
                  >
                    <Icon as={Delete} size={18} className="text-muted-foreground" />
                  </Pressable>
                </View>
              </View>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}
