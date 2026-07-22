import * as React from 'react';
import { useState } from 'react';
import { Modal, View, Pressable, KeyboardAvoidingView, Platform } from 'react-native';
import { X } from 'lucide-react-native';
import { Text } from '@/components/ui/text';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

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
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<(typeof METHODS)[number]>('cash');
  const [note, setNote] = useState('');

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
        <View className="bg-white dark:bg-surface-dark rounded-t-3xl px-5 pt-5 pb-8">
          <View className="flex-row items-center justify-between mb-4">
            <Text className="text-lg font-semibold">Record Payment</Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <X size={20} color="#64748b" />
            </Pressable>
          </View>

          <Text className="text-sm font-medium mb-2 text-neutral-700">Amount</Text>
          <Input
            placeholder={`${currencySymbol} 0`}
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
            className="mb-4 h-14 text-xl"
            autoFocus
          />

          <Text className="text-sm font-medium mb-2 text-neutral-700">Payment Method</Text>
          <View className="flex-row gap-2 mb-4">
            {METHODS.map((m) => (
              <Pressable
                key={m}
                onPress={() => setMethod(m)}
                className={cn(
                  'flex-1 items-center rounded-btn border py-3 capitalize',
                  method === m ? 'border-primary bg-primary-light' : 'border-border',
                )}
              >
                <Text className={method === m ? 'text-primary font-semibold' : ''}>{m}</Text>
              </Pressable>
            ))}
          </View>

          <Text className="text-sm font-medium mb-2 text-neutral-700">Note (optional)</Text>
          <Input value={note} onChangeText={setNote} className="mb-6" />

          <Button onPress={submit} loading={submitting}>
            <Text>Record Payment</Text>
          </Button>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
