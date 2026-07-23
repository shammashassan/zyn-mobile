import * as React from 'react';
import { View, Pressable, Image } from 'react-native';
import { Package } from 'lucide-react-native';
import { Text } from '@/components/ui/text';
import { StockBadge } from './stock-badge';
import type { Product } from '@/db/schema';
import { formatMoney } from '@/lib/currency';

export function ProductGridCard({
  product,
  currencySymbol,
  onPress,
}: {
  product: Product;
  currencySymbol: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className="w-full rounded-card border border-border dark:border-border-dark bg-white dark:bg-surface-dark overflow-hidden shadow-sm shadow-black/5"
    >
      <View className="h-32 items-center justify-center bg-neutral-100 dark:bg-neutral-800">
        {product.imagePath ? (
          <Image source={{ uri: product.imagePath }} className="h-32 w-full" resizeMode="cover" />
        ) : (
          <Package size={32} color="#94a3b8" />
        )}
      </View>
      <View className="p-3">
        <Text className="font-medium text-neutral-900 dark:text-neutral-50" numberOfLines={1}>
          {product.name}
        </Text>
        <Text className="text-primary dark:text-blue-400 font-semibold mt-1">
          {formatMoney(product.sellingPrice, currencySymbol)}
        </Text>
        <View className="flex-row items-center justify-between mt-2">
          <Text className="text-xs text-neutral-500 dark:text-neutral-400">
            {product.stockQuantity} {product.unit}
          </Text>
          <StockBadge product={product} />
        </View>
      </View>
    </Pressable>
  );
}
