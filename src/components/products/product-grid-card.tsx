import * as React from 'react';
import { View, Pressable, Image } from 'react-native';
import { Package, TrendingUp } from 'lucide-react-native';
import { Text } from '@/components/ui/text';
import { Icon } from '@/components/ui/icon';
import { StockBadge } from './stock-badge';
import type { Product } from '@/db/schema';
import { formatMoney } from '@/lib/currency';
import { calculateMarginPercent } from './product-health';

export function ProductGridCard({
  product,
  currencySymbol,
  onPress,
}: {
  product: Product;
  currencySymbol: string;
  onPress: () => void;
}) {
  const margin = calculateMarginPercent(product.costPrice, product.sellingPrice);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`View ${product.name}`}
      className="w-full rounded-3xl border border-border bg-card overflow-hidden shadow-sm active:scale-98"
    >
      <View className="h-32 items-center justify-center bg-muted relative">
        {product.imagePath ? (
          <Image source={{ uri: product.imagePath }} className="h-32 w-full" resizeMode="cover" />
        ) : (
          <Icon as={Package} size={36} className="text-muted-foreground" />
        )}
        {margin > 0 && (
          <View className="absolute top-2 right-2 flex-row items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5">
            <Icon as={TrendingUp} size={10} className="text-primary" />
            <Text className="text-[10px] font-bold text-primary">
              {margin}%
            </Text>
          </View>
        )}
      </View>

      <View className="p-3.5">
        <Text className="font-bold text-sm text-foreground mb-1" numberOfLines={1}>
          {product.name}
        </Text>

        <Text className="text-base font-extrabold text-primary mb-2">
          {formatMoney(product.sellingPrice, currencySymbol)}
        </Text>

        <View className="flex-row items-center justify-between pt-2 border-t border-border">
          <Text className="text-xs font-medium text-muted-foreground" numberOfLines={1}>
            {product.stockQuantity} {product.unit}
          </Text>
          <StockBadge product={product} />
        </View>
      </View>
    </Pressable>
  );
}
