import * as React from 'react';
import { View, Pressable } from 'react-native';
import { Minus, Plus, Trash2 } from 'lucide-react-native';
import { Text } from '@/components/ui/text';
import { Icon } from '@/components/ui/icon';
import { useCartStore, type CartItem } from '@/stores/cartStore';
import { formatMoney } from '@/lib/currency';

export function CartLine({ item, currencySymbol }: { item: CartItem; currencySymbol: string }) {
  const { incrementItem, decrementItem, removeItem } = useCartStore();
  const lineTotal = item.unitPrice * item.quantity;

  return (
    <View className="flex-row items-center justify-between rounded-2xl border border-border bg-card px-2.5 py-2.5 mb-2 shadow-sm">
      <View className="flex-1 pr-1.5">
        <Text className="text-sm font-medium text-foreground" numberOfLines={1}>
          {item.productName}
        </Text>
        <Text className="text-[11px] text-muted-foreground">
          {formatMoney(item.unitPrice, currencySymbol)} / {item.unit}
        </Text>
      </View>

      <View className="flex-row items-center gap-1.5 mr-2">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Decrease ${item.productName} quantity`}
          onPress={() => decrementItem(item.productId)}
          className="h-7 w-7 items-center justify-center rounded-lg bg-muted active:scale-95"
        >
          <Icon as={Minus} size={12} className="text-foreground" />
        </Pressable>
        <Text className="w-6 text-center text-sm font-bold text-foreground">{item.quantity}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Increase ${item.productName} quantity`}
          onPress={() => incrementItem(item.productId)}
          disabled={item.quantity >= item.availableStock}
          className="h-7 w-7 items-center justify-center rounded-lg bg-primary/10 active:scale-95 disabled:opacity-40"
        >
          <Icon as={Plus} size={12} className="text-primary" />
        </Pressable>
      </View>

      <Text className="shrink-0 text-right text-sm font-semibold text-foreground" numberOfLines={1}>{formatMoney(lineTotal, currencySymbol)}</Text>

      <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${item.productName} from cart`} onPress={() => removeItem(item.productId)} className="ml-1 h-7 w-7 items-center justify-center rounded-lg bg-destructive/10 active:scale-95">
        <Icon as={Trash2} size={13} className="text-destructive" />
      </Pressable>
    </View>
  );
}
