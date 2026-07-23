import * as React from 'react';
import { useState, useCallback } from 'react';
import { View, FlatList, Pressable, RefreshControl } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { Search, Plus, PackageSearch } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Input } from '@/components/ui/input';
import { ProductGridCard } from '@/components/products/product-grid-card';
import { useProducts } from '@/hooks/useProducts';
import { useCategories } from '@/hooks/useCategories';
import { useSettings } from '@/hooks/useSettings';
import type { StockFilter, ProductSort } from '@/repositories/products.repo';
import { cn } from '@/lib/utils';

const STOCK_FILTERS: { key: StockFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'in_stock', label: 'In Stock' },
  { key: 'low', label: 'Low' },
  { key: 'out', label: 'Out' },
];

export default function ProductsIndex() {
  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState<StockFilter>('all');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [sort] = useState<ProductSort>('name');

  const { data: products, isLoading } = useProducts({ search, stockFilter, categoryId, sort });
  const { data: categories } = useCategories();
  const { data: settings } = useSettings();
  const symbol = settings?.currency_symbol ?? '₹';

  const queryClient = useQueryClient();

  useFocusEffect(
    useCallback(() => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    }, [queryClient])
  );

  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await queryClient.invalidateQueries({ queryKey: ['products'] });
    setRefreshing(false);
  }, [queryClient]);

  return (
    <Screen>
      <View className="flex-row items-center justify-between px-4 pt-2 pb-2">
        <Text className="text-2xl font-bold text-neutral-900 dark:text-neutral-50">Products</Text>
        <Pressable
          onPress={() => router.push('/(tabs)/products/new')}
          className="h-10 w-10 items-center justify-center rounded-full bg-primary"
        >
          <Plus size={20} color="#fff" />
        </Pressable>
      </View>

      <View className="px-4 mb-2">
        <View className="flex-row items-center rounded-input border border-border dark:border-border-dark bg-white dark:bg-surface-dark px-3">
          <Search size={16} color="#64748b" />
          <Input
            placeholder="Search name, SKU, barcode"
            value={search}
            onChangeText={setSearch}
            className="border-0 bg-transparent flex-1 h-11"
          />
        </View>
      </View>

      <View className="px-4 mb-3">
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={STOCK_FILTERS}
          keyExtractor={(f) => f.key}
          contentContainerClassName="gap-2"
          renderItem={({ item }) => (
            <Pressable
              onPress={() => setStockFilter(item.key)}
              className={cn(
                'rounded-full border px-3.5 py-1.5',
                stockFilter === item.key
                  ? 'border-primary bg-primary'
                  : 'border-border dark:border-border-dark bg-white dark:bg-surface-dark',
              )}
            >
              <Text className={cn('text-sm', stockFilter === item.key ? 'text-white font-semibold' : 'text-neutral-700 dark:text-neutral-300')}>
                {item.label}
              </Text>
            </Pressable>
          )}
        />
      </View>

      {(categories?.length ?? 0) > 0 && (
        <View className="px-4 mb-3">
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={[{ id: null, name: 'All Categories' }, ...(categories ?? [])]}
            keyExtractor={(c) => c.id ?? 'all'}
            contentContainerClassName="gap-2"
            renderItem={({ item }) => (
              <Pressable
                onPress={() => setCategoryId(item.id)}
                className={cn(
                  'rounded-full border px-3.5 py-1.5',
                  categoryId === item.id
                    ? 'border-primary bg-primary'
                    : 'border-border dark:border-border-dark bg-white dark:bg-surface-dark',
                )}
              >
                <Text className={cn('text-sm', categoryId === item.id ? 'text-white font-semibold' : 'text-neutral-700 dark:text-neutral-300')}>
                  {item.name}
                </Text>
              </Pressable>
            )}
          />
        </View>
      )}

      <FlatList
        data={products ?? []}
        keyExtractor={(p) => p.id}
        numColumns={2}
        columnWrapperClassName="justify-between px-4"
        contentContainerClassName="pb-8 gap-3"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          !isLoading ? (
            <View className="items-center py-16">
              <PackageSearch size={32} color="#94a3b8" />
              <Text className="text-neutral-500 mt-3">No products yet</Text>
              <Pressable onPress={() => router.push('/(tabs)/products/new')} className="mt-3">
                <Text className="text-primary font-semibold">+ Add your first product</Text>
              </Pressable>
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <View className="w-[48%] mb-3">
            <ProductGridCard
              product={item}
              currencySymbol={symbol}
              onPress={() => router.push(`/(tabs)/products/${item.id}`)}
            />
          </View>
        )}
      />
    </Screen>
  );
}
