import * as React from 'react';
import { useState, useEffect } from 'react';
import { Modal, View, Pressable, KeyboardAvoidingView, Platform, Keyboard } from 'react-native';
import { X } from 'lucide-react-native';
import { Text } from '@/components/ui/text';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/lib/i18n';

const METHODS = ['cash', 'card', 'transfer'] as const;

export function RecordPaymentModal({
  visible,
  onClose,
  onSubmit,
  currencySymbol,
  submitting,
}: {
  visible: boolean;
  onClose: () => void;
  onSubmit: (amount: number, method: string, note?: string) => void;
  currencySymbol: string;
  submitting?: boolean;
}) {
  const { t } = useTranslation();
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<(typeof METHODS)[number]>('cash');
  const [note, setNote] = useState('');
  const [keyboardOffset, setKeyboardOffset] = useState(0);

  useEffect(() => {
    const showSub = Keyboard.addListener('keyboardDidShow', (e) => {
      setKeyboardOffset(e.endCoordinates.height);
    });
    const hideSub = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardOffset(0);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  function submit() {
    const value = parseFloat(amount);
    if (!value || value <= 0) return;
    onSubmit(value, method, note || undefined);
    setAmount('');
    setNote('');
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1 justify-end"
      >
        <Pressable className="flex-1 bg-black/40" onPress={onClose} />
        <View 
          className="bg-card rounded-t-3xl px-5 pt-5 pb-8 border-t border-border"
          style={{ marginBottom: keyboardOffset > 0 ? keyboardOffset + 12 : 0 }}
        >
          <View className="flex-row items-center justify-between mb-4">
            <Text className="text-lg font-semibold text-foreground">{t('suppliers.recordPayment')}</Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <Icon as={X} size={20} className="text-muted-foreground" />
            </Pressable>
          </View>

          <Text className="text-sm font-medium mb-2 text-foreground">{t('common.amount')}</Text>
          <Input
            placeholder={`${currencySymbol} 0`}
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
            className="mb-4 h-14 text-xl"
            autoFocus
          />

          <Text className="text-sm font-medium mb-2 text-foreground">{t('sales.paymentMethod')}</Text>
          <View className="flex-row gap-2 mb-4">
            {METHODS.map((m) => (
              <Pressable
                key={m}
                onPress={() => setMethod(m)}
                className={cn( 'flex-1 items-center justify-center rounded-btn border py-3 px-1 capitalize', method === m ? 'border-primary bg-primary/10' : 'border-border bg-card', )}
              >
                <Text className={cn('text-center', method === m ? 'text-primary font-semibold' : '')}>
                  {m === 'cash' ? t('sales.cash') : m === 'card' ? t('sales.card') : t('salary.bankTransfer')}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text className="text-sm font-medium mb-2 text-foreground">{t('common.notes')}</Text>
          <Input value={note} onChangeText={setNote} className="mb-6" />

          <Button onPress={submit} loading={submitting}>
            <Text>{t('suppliers.recordPayment')}</Text>
          </Button>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
