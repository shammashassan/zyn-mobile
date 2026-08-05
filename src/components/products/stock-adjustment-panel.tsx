import * as React from 'react';
import { useState } from 'react';
import { View, Pressable } from 'react-native';
import { Text } from '@/components/ui/text';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { useAdjustStock } from '@/hooks/useProducts';
import { cn } from '@/lib/utils';
import type { AdjustmentReason, AdjustmentType } from '@/repositories/products.repo';
import { Check } from 'lucide-react-native';

import { useTranslation } from '@/lib/i18n';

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
  const { t } = useTranslation();

  const TYPES: { key: AdjustmentType; label: string }[] = [
    { key: 'add', label: t('products.addStock') + ' ▲' },
    { key: 'remove', label: t('products.removeStock') + ' ▼' },
    { key: 'set', label: t('products.setExactStock') + ' =' },
  ];

  async function submit() {
    const qty = parseFloat(quantity);
    if (!qty && type !== 'set') return;
    await adjustStock.mutateAsync({ productId, type, quantity: qty || 0, reason, note: note || undefined });
    onDone();
  }

  return (
    <Card className="rounded-3xl p-5 border border-border bg-card shadow-sm">
      <Text className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-3">
        {t('products.adjustStock')}
      </Text>

      {/* Adjustment Type Segmented Selector */}
      <View className="flex-row gap-2 mb-4">
        {TYPES.map((t) => (
          <Pressable
            key={t.key}
            onPress={() => setType(t.key)}
            className={cn( 'flex-1 items-center justify-center rounded-2xl border py-2.5', type === t.key ? 'border-primary bg-primary/10' : 'border-border bg-muted' )}
          >
            <Text
              className={cn( 'text-xs font-semibold', type === t.key ? 'text-primary font-bold' : 'text-muted-foreground' )}
            >
              {t.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Quantity Input */}
      <Text className="text-xs font-medium text-muted-foreground mb-1 px-1">{t('products.quantity')}</Text>
      <Input
        value={quantity}
        onChangeText={setQuantity}
        keyboardType="decimal-pad"
        placeholder={t('products.quantityPlaceholder')}
        className="h-12 rounded-2xl bg-card border border-border text-sm font-medium mb-4"
      />

      {/* Reason Filter Chips */}
      <Text className="text-xs font-medium text-muted-foreground mb-2 px-1">{t('products.adjustmentReason')}</Text>
      <View className="flex-row flex-wrap gap-2 mb-4">
        {REASONS.map((r) => (
          <Pressable
            key={r}
            onPress={() => setReason(r)}
            className={cn( 'rounded-full border px-3.5 py-1.5 capitalize', reason === r ? 'border-primary bg-primary' : 'border-border bg-card' )}
          >
            <Text
              className={cn( 'text-xs font-medium', reason === r ? 'text-primary-foreground font-bold' : 'text-foreground' )}
            >
              {t(`products.reason.${r}`)}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Note Input */}
      <Text className="text-xs font-medium text-muted-foreground mb-1 px-1">{t('products.reasonNoteOptional')}</Text>
      <Input
        value={note}
        onChangeText={setNote}
        placeholder={t('products.reasonNotePlaceholder')}
        className="h-12 rounded-2xl bg-card border border-border text-sm font-medium mb-5"
      />

      {/* Save Button */}
      <Button
        onPress={submit}
        loading={adjustStock.isPending}
        className="h-12 rounded-2xl bg-primary flex-row items-center justify-center gap-2"
      >
        <Icon as={Check} size={18} className="text-primary-foreground" />
        <Text className="text-sm font-bold text-primary-foreground">{t('products.saveStockAdjustment')}</Text>
      </Button>
    </Card>
  );
}
