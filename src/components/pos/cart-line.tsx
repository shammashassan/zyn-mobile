import * as React from 'react';
import { View, Pressable } from 'react-native';
import { useColorScheme } from 'nativewind';
import { Minus, Plus, Trash2 } from 'lucide-react-native';
import { Text } from '@/components/ui/text';
import { useCartStore, type CartItem } from '@/stores/cartStore';
import { formatMoney } from '@/lib/currency';

export function CartLine({ item, currencySymbol }: { item: CartItem; currencySymbol: string }) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { incrementItem, decrementItem, removeItem } = useCartStore();
  const lineTotal = item.unitPrice * item.quantity;

  const iconColor = isDark ? '#f8fafc' : '#334155';

  return (
    <View className="flex-row items-center justify-between py-3 border-b border-border dark:border-border-dark">
      <View className="flex-1 pr-2">
        <Text className="font-medium" numberOfLines={1}>
          {item.productName}
        </Text>
        <Text className="text-xs text-neutral-500 dark:text-neutral-400">
          {formatMoney(item.unitPrice, currencySymbol)} / {item.unit}
        </Text>
      </View>

      <View className="flex-row items-center gap-2 mr-3">
        <Pressable
          onPress={() => decrementItem(item.productId)}
          className="h-7 w-7 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-800"
        >
          <Minus size={14} color={iconColor} />
        </Pressable>
        <Text className="w-6 text-center font-medium">{item.quantity}</Text>
        <Pressable
          onPress={() => incrementItem(item.productId)}
          disabled={item.quantity >= item.availableStock}
          className="h-7 w-7 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-800 disabled:opacity-40"
        >
          <Plus size={14} color={iconColor} />
        </Pressable>
      </View>

      <Text className="w-16 text-right font-semibold">{formatMoney(lineTotal, currencySymbol)}</Text>

      <Pressable onPress={() => removeItem(item.productId)} className="pl-2">
        <Trash2 size={16} color="#dc2626" />
      </Pressable>
    </View>
  );
}
