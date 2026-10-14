import * as React from 'react';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, View, ScrollView } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import {
  Plus,
  Search,
  Package,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Tag,
} from 'lucide-react-native';
import { useQueryClient } from '@tanstack/react-query';

import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Input } from '@/components/ui/input';
import { Icon } from '@/components/ui/icon';
import { PageHeader } from '@/components/shared/page-header';
import { StatCard, StatGroup } from '@/components/shared/stat-card';
import { ProductGridCard } from '@/components/products/product-grid-card';
import { calculateCatalogHealth } from '@/components/products/product-health';
import { useProducts } from '@/hooks/useProducts';
import { useCategories } from '@/hooks/useCategories';
import { useSettings } from '@/hooks/useSettings';
import { useTranslation } from '@/lib/i18n';
import { useRoleStore } from '@/stores/roleStore';
import { OwnerPinModal } from '@/components/shared/owner-pin-modal';

export default function ProductsIndex() {
  const [stockFilter, setStockFilter] = useState<'all' | 'in_stock' | 'low' | 'out'>('all');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const { t } = useTranslation();
  const { isCashierMode, isOwnerUnlocked } = useRoleStore();
  const isRestricted = isCashierMode && !isOwnerUnlocked;
  const [pinModalVisible, setPinModalVisible] = useState(false);

  const queryClient = useQueryClient();
  const { data: allProducts } = useProducts({ stockFilter: 'all' });
  const { data: products, isLoading } = useProducts({
    stockFilter,
    categoryId: categoryId ?? undefined,
    search: search.trim() || undefined,
  });
  const { data: categories } = useCategories();
  const { data: settings } = useSettings();

  const symbol = settings?.currency_symbol ?? '₹';
  const health = calculateCatalogHealth(allProducts ?? []);

  useFocusEffect(
    useCallback(() => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    }, [queryClient]),
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await queryClient.invalidateQueries({ queryKey: ['products'] });
    setRefreshing(false);
  }, [queryClient]);

  return (
    <Screen>
      <PageHeader
        title={t('products.title')}
        subtitle={t('products.subtitle', { count: health.totalProducts })}
        actionIcon={Plus}
        onAction={() => {
          if (isRestricted) {
            setPinModalVisible(true);
          } else {
            router.push('/(tabs)/products/new');
          }
        }}
        actionLabel={t('products.addProduct')}
      />

      <View className="px-4 pt-1">
        <Text className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground mb-2">
          {t('products.inventorySummary')}
        </Text>
      </View>

      {/* Stat Cards filter by stock status when pressed */}
      <StatGroup className="py-0 mb-3">
        <StatCard
          label={t('products.catalog')}
          value={String(health.totalProducts)}
          tone="primary"
          onPress={() => setStockFilter('all')}
        />
        <StatCard
          label={t('products.inStock')}
          value={String(health.inStockCount)}
          icon={CheckCircle}
          tone="success"
          onPress={() => setStockFilter('in_stock')}
        />
        <StatCard
          label={t('products.lowStock')}
          value={String(health.lowStockCount)}
          icon={AlertTriangle}
          tone="warning"
          onPress={() => setStockFilter('low')}
        />
        <StatCard
          label={t('products.outOfStock')}
          value={String(health.outOfStockCount)}
          icon={XCircle}
          tone="danger"
          onPress={() => setStockFilter('out')}
        />
      </StatGroup>

      <View className="px-4 mb-3">
        <Text className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground mb-2">
          {t('products.searchAndCategories')}
        </Text>

        {/* Search Bar */}
        <View className="flex-row items-center gap-2 rounded-2xl border border-border bg-card px-3 shadow-sm mb-2.5">
          <Icon as={Search} size={16} className="text-muted-foreground" />
          <Input
            accessibilityLabel={t('products.searchPlaceholder')}
            placeholder={t('products.searchPlaceholder')}
            value={search}
            onChangeText={setSearch}
            className="h-11 flex-1 border-0 bg-transparent px-0 text-sm font-medium shadow-none"
          />
        </View>

        {/* Category Filter Tabs */}
        {(categories?.length ?? 0) > 0 && (
          <View className="flex-row items-center gap-2">
            <View className="h-9 w-9 items-center justify-center rounded-xl bg-muted">
              <Icon as={Tag} size={15} className="text-muted-foreground" />
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-1">
              <View className="flex-row items-center gap-2">
                {[{ id: null, name: t('products.allCategories') }, ...(categories ?? [])].map((c) => {
                  const isSelected = categoryId === c.id;
                  return (
                    <Pressable
                      key={c.id ?? 'all'}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                      onPress={() => setCategoryId(c.id)}
                      className={
                        isSelected
                          ? 'min-h-9 rounded-xl bg-primary px-3.5 flex-row items-center justify-center active:scale-95'
                          : 'min-h-9 rounded-xl border border-border bg-card px-3.5 flex-row items-center justify-center active:scale-95'
                      }
                    >
                      <Text
                        className={
                          isSelected
                            ? 'text-xs font-bold text-primary-foreground'
                            : 'text-xs font-bold text-muted-foreground'
                        }
                      >
                        {c.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>
          </View>
        )}
      </View>

      <View className="px-4 pt-1 pb-1">
        <Text className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
          {t('products.catalogItems', { count: products?.length ?? 0 })}
        </Text>
      </View>

      {/* 2-in-one-row Grid Cards with Picture */}
      <FlatList
        data={products ?? []}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperClassName="gap-3 mb-3"
        contentContainerClassName="px-4 pt-2 pb-28"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={!isLoading ? <ProductsEmptyState /> : null}
        renderItem={({ item }) => (
          <View className="flex-1">
            <ProductGridCard
              product={item}
              currencySymbol={symbol}
              onPress={() => router.push(`/(tabs)/products/${item.id}`)}
            />
          </View>
        )}
      />

      <OwnerPinModal
        visible={pinModalVisible}
        onClose={() => setPinModalVisible(false)}
        onSuccess={() => {
          setPinModalVisible(false);
          router.push('/(tabs)/products/new');
        }}
        title={t('settings.enterOwnerPin')}
        subtitle={t('settings.cashierModeSub')}
      />
    </Screen>
  );
}

function ProductsEmptyState() {
  const { t } = useTranslation();
  return (
    <View className="items-center px-6 py-12">
      <View className="h-12 w-12 items-center justify-center rounded-2xl bg-primary-light ">
        <Icon as={Package} size={22} className="text-primary" />
      </View>
      <Text className="mt-3 font-bold text-foreground">{t('products.noProductsFound')}</Text>
      <Text className="mt-1 text-center text-xs text-muted-foreground max-w-[240px]">
        {t('products.addFirstProduct')}
      </Text>
    </View>
  );
}
