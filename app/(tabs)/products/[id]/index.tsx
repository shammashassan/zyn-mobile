import * as React from 'react';
import { useState } from 'react';
import { View, Pressable, Image, Alert } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { ChevronLeft, Package, SlidersHorizontal } from 'lucide-react-native';
import { ScrollScreen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StockBadge } from '@/components/products/stock-badge';
import { StockAdjustmentPanel } from '@/components/products/stock-adjustment-panel';
import { useProduct, useStockMovements, useDeactivateProduct } from '@/hooks/useProducts';
import { useCategories } from '@/hooks/useCategories';
import { useSettings } from '@/hooks/useSettings';
import { formatMoney } from '@/lib/currency';
import { format } from 'date-fns';

const MOVEMENT_LABEL: Record<string, string> = {
  sale: 'Sale',
  purchase: 'Purchase',
  adjustment: 'Adjustment',
  return: 'Return',
  opening: 'Opening Stock',
};

export default function ProductDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: product } = useProduct(id);
  const { data: movements } = useStockMovements(id);
  const { data: categories } = useCategories();
  const { data: settings } = useSettings();
  const deactivateProduct = useDeactivateProduct();
  const [showAdjust, setShowAdjust] = useState(false);

  const symbol = settings?.currency_symbol ?? '₹';
  const category = categories?.find((c) => c.id === product?.categoryId);
  const margin =
    product && product.sellingPrice > 0
      ? ((product.sellingPrice - product.costPrice) / product.sellingPrice) * 100
      : 0;

  if (!product) {
    return (
      <ScrollScreen>
        <Text className="text-neutral-500 text-center mt-10">Loading…</Text>
      </ScrollScreen>
    );
  }

  function confirmDeactivate() {
    Alert.alert('Deactivate product?', `"${product!.name}" will be hidden from lists and POS.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Deactivate',
        style: 'destructive',
        onPress: async () => {
          await deactivateProduct.mutateAsync(product!.id);
          router.back();
        },
      },
    ]);
  }

  return (
    <ScrollScreen>
      <View className="flex-row items-center justify-between pt-2 pb-4">
        <Pressable onPress={() => router.back()} className="p-2 -ml-2 flex-row items-center">
          <ChevronLeft size={22} color="#0f172a" />
        </Pressable>
        <Pressable onPress={() => router.push(`/(tabs)/products/${product.id}/edit`)}>
          <Text className="text-primary font-semibold">Edit</Text>
        </Pressable>
      </View>

      <View className="items-center mb-4">
        <View className="h-28 w-28 items-center justify-center rounded-card bg-neutral-100 dark:bg-neutral-700 mb-3">
          {product.imagePath ? (
            <Image source={{ uri: product.imagePath }} className="h-28 w-28 rounded-card" />
          ) : (
            <Package size={32} color="#94a3b8" />
          )}
        </View>
        <Text className="text-xl font-bold">{product.name}</Text>
        {category && <Text className="text-neutral-500">{category.name}</Text>}
        <View className="flex-row gap-3 mt-1">
          {product.sku && <Text className="text-xs text-neutral-500">SKU: {product.sku}</Text>}
          {product.barcode && <Text className="text-xs text-neutral-500">Barcode: {product.barcode}</Text>}
        </View>
      </View>

      <Card className="mb-4">
        <View className="flex-row justify-between mb-2">
          <Text className="text-neutral-500">Cost Price</Text>
          <Text className="font-medium">{formatMoney(product.costPrice, symbol)}</Text>
        </View>
        <View className="flex-row justify-between mb-2">
          <Text className="text-neutral-500">Selling Price</Text>
          <Text className="font-medium">{formatMoney(product.sellingPrice, symbol)}</Text>
        </View>
        <View className="flex-row justify-between">
          <Text className="text-neutral-500">Margin</Text>
          <Text className={margin >= 0 ? 'text-success font-medium' : 'text-danger font-medium'}>
            {margin.toFixed(0)}%
          </Text>
        </View>
      </Card>

      <Card className="mb-4">
        <View className="flex-row items-center justify-between">
          <View>
            <Text className="text-neutral-500 text-sm">Current Stock</Text>
            <Text className="text-2xl font-bold">
              {product.stockQuantity} {product.unit}
            </Text>
          </View>
          <StockBadge product={product} />
        </View>
        <Pressable
          onPress={() => setShowAdjust((s) => !s)}
          className="flex-row items-center gap-2 mt-3 self-start"
        >
          <SlidersHorizontal size={14} color="#2563eb" />
          <Text className="text-primary font-medium text-sm">
            {showAdjust ? 'Hide adjustment form' : 'Adjust Stock'}
          </Text>
        </Pressable>
      </Card>

      {showAdjust && (
        <StockAdjustmentPanel productId={product.id} onDone={() => setShowAdjust(false)} />
      )}

      <Text className="text-lg font-semibold mb-3 mt-6">Stock Movement History</Text>
      <Card className="mb-6">
        {(movements?.length ?? 0) === 0 && <Text className="text-neutral-500">No movements yet</Text>}
        {movements?.map((m, idx) => (
          <View
            key={m.id}
            className={
              idx < (movements?.length ?? 0) - 1
                ? 'flex-row items-center justify-between py-2 border-b border-border dark:border-border-dark'
                : 'flex-row items-center justify-between py-2'
            }
          >
            <View>
              <Text className="font-medium">{MOVEMENT_LABEL[m.type] ?? m.type}</Text>
              <Text className="text-xs text-neutral-500">{format(m.createdAt, 'dd MMM, h:mm a')}</Text>
            </View>
            <Text className={m.quantityChange >= 0 ? 'text-success font-semibold' : 'text-danger font-semibold'}>
              {m.quantityChange >= 0 ? '+' : ''}
              {m.quantityChange} {product.unit}
            </Text>
          </View>
        ))}
      </Card>

      <Button variant="outline" onPress={confirmDeactivate} loading={deactivateProduct.isPending}>
        <Text className="text-danger">Deactivate Product</Text>
      </Button>
    </ScrollScreen>
  );
}
