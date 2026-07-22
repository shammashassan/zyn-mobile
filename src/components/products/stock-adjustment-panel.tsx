import * as React from 'react';
import { useState } from 'react';
import { View, Pressable } from 'react-native';
import { Text } from '@/components/ui/text';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useAdjustStock } from '@/hooks/useProducts';
import { cn } from '@/lib/utils';
import type { AdjustmentReason, AdjustmentType } from '@/repositories/products.repo';

const TYPES: { key: AdjustmentType; label: string }[] = [
  { key: 'add', label: 'Add Stock ▲' },
  { key: 'remove', label: 'Remove Stock ▼' },
  { key: 'set', label: 'Set Exact' },
];

const REASONS: AdjustmentReason[] = ['manual', 'damage', 'return', 'correction'];

export function StockAdjustmentPanel({
  productId,
  onDone,
}: {
  productId: string;
  onDone: () => void;
}) {
  const [type, setType] = useState<AdjustmentType>('add');
  const [quantity, setQuantity] = useState('');
  const [reason, setReason] = useState<AdjustmentReason>('manual');
  const [note, setNote] = useState('');
  const adjustStock = useAdjustStock();

  async function submit() {
    const qty = parseFloat(quantity);
    if (!qty && type !== 'set') return;
    await adjustStock.mutateAsync({ productId, type, quantity: qty || 0, reason, note: note || undefined });
    onDone();
  }

  return (
    <Card className="mt-4">
      <Text className="font-semibold mb-3">Adjust Stock</Text>

      <View className="flex-row gap-2 mb-3">
        {TYPES.map((t) => (
          <Pressable
            key={t.key}
            onPress={() => setType(t.key)}
            className={cn(
              'flex-1 items-center rounded-btn border py-2',
              type === t.key ? 'border-primary bg-primary-light' : 'border-border',
            )}
          >
            <Text className={cn('text-xs', type === t.key && 'text-primary font-semibold')}>{t.label}</Text>
          </Pressable>
        ))}
      </View>

      <Input
        value={quantity}
        onChangeText={setQuantity}
        keyboardType="decimal-pad"
        placeholder="Quantity"
        className="mb-3"
      />

      <View className="flex-row flex-wrap gap-2 mb-3">
        {REASONS.map((r) => (
          <Pressable
            key={r}
            onPress={() => setReason(r)}
            className={cn(
              'rounded-full border px-3 py-1.5 capitalize',
              reason === r ? 'border-primary bg-primary-light' : 'border-border',
            )}
          >
            <Text className={cn('text-xs', reason === r && 'text-primary font-semibold')}>{r}</Text>
          </Pressable>
        ))}
      </View>

      <Input value={note} onChangeText={setNote} placeholder="Note (optional)" className="mb-4" />

      <Button onPress={submit} loading={adjustStock.isPending}>
        <Text>Save Adjustment</Text>
      </Button>
    </Card>
  );
}
