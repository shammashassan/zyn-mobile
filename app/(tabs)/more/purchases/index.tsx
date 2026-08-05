import * as React from 'react';
import { useMemo, useState } from 'react';
import { ActivityIndicator, View, FlatList, Pressable } from 'react-native';
import { router } from 'expo-router';
import { Plus, ShoppingCart, ChevronRight, CheckCircle2, Clock, Search, SlidersHorizontal } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Input } from '@/components/ui/input';
import { Icon } from '@/components/ui/icon';
import { useInfinitePurchases, usePurchases } from '@/hooks/usePurchases';
import { useSettings } from '@/hooks/useSettings';
import { useTranslation } from '@/lib/i18n';
import {
  calculatePurchaseTotals,
  formatReceivingStatusBadgeText,
} from '@/components/purchases/purchase-summary';
import { formatMoney } from '@/lib/currency';
import { format } from 'date-fns';
import { PageHeader } from '@/components/shared/page-header';
import { StatCard, StatGroup } from '@/components/shared/stat-card';
import { cn } from '@/lib/utils';

type PurchaseFilter = 'all' | 'received' | 'pending';

export default function PurchasesIndex() {
  const { t } = useTranslation();
  const { data: allPurchases } = usePurchases();
  const { data: settings } = useSettings();
  const symbol = settings?.currency_symbol ?? '₹';
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<PurchaseFilter>('all');

  const queryParams = useMemo(
    () => ({
      filter,
      search: query.trim() || undefined,
    }),
    [filter, query]
  );

  const {
    data,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useInfinitePurchases(queryParams, 30);

  const purchaseItems = useMemo(
    () => data?.pages.flatMap((page) => page.items) ?? [],
    [data]
  );

  const totalCount = data?.pages[0]?.totalCount ?? purchaseItems.length;
  const totals = calculatePurchaseTotals(allPurchases ?? []);

  return (
    <Screen>
      <PageHeader
        title={t('purchases.purchases')}
        subtitle={t('purchases.receivingOrdersLogged', { count: totals.totalPurchases })}
        showBack
        onBack={() => router.navigate('/(tabs)/more')}
        actionIcon={Plus}
        onAction={() => router.push('/more/purchases/new')}
        actionLabel={t('purchases.newPurchase')}
      />

      <View className="px-4 pt-1">
        <Text className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground mb-2">
          {t('purchases.purchaseMetrics')}
        </Text>
      </View>

      <StatGroup className="py-0 mb-3">
        <StatCard
          label={t('purchases.orders')}
          value={String(totals.totalPurchases)}
          icon={ShoppingCart}
          tone="primary"
        />
        <StatCard
          label={t('purchases.totalSpend')}
          value={formatMoney(totals.totalValue, symbol)}
          tone="neutral"
        />
        <StatCard
          label={t('purchases.received')}
          value={String(totals.receivedCount)}
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          label={t('purchases.pending')}
          value={String(totals.pendingCount)}
          icon={Clock}
          tone="warning"
        />
      </StatGroup>

      <View className="px-4 mb-3">
        <Text className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground mb-2">
          {t('purchases.searchAndFilters')}
        </Text>
        <View className="flex-row items-center gap-2 rounded-2xl border border-border bg-card px-3 shadow-sm mb-2.5">
          <Icon as={Search} size={16} className="text-muted-foreground" />
          <Input
            accessibilityLabel={t('purchases.searchPlaceholder')}
            value={query}
            onChangeText={setQuery}
            placeholder={t('purchases.searchPlaceholder')}
            className="h-11 flex-1 border-0 bg-transparent px-0 text-sm font-medium shadow-none"
          />
        </View>

        <View className="mt-2 flex-row items-center gap-2">
          <View className="h-9 w-9 items-center justify-center rounded-xl bg-muted">
            <Icon as={SlidersHorizontal} size={15} className="text-muted-foreground" />
          </View>
          {(['all', 'received', 'pending'] as PurchaseFilter[]).map((value) => (
            <Pressable
              key={value}
              accessibilityRole="button"
              accessibilityState={{ selected: filter === value }}
              onPress={() => setFilter(value)}
              className={
                filter === value
                  ? 'min-h-9 rounded-xl bg-primary px-3.5 items-center justify-center active:scale-95'
                  : 'min-h-9 rounded-xl border border-border bg-card px-3.5 items-center justify-center active:scale-95'
              }
            >
              <Text
                className={
                  filter === value
                    ? 'text-xs font-bold text-primary-foreground'
                    : 'text-xs font-bold text-muted-foreground'
                }
              >
                {value === 'all' ? t('common.all') : value === 'received' ? t('purchases.received') : t('purchases.pending')}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View className="px-4 pt-1 pb-1">
        <Text className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
          {t('purchases.purchaseOrdersCount', { count: totalCount })}
        </Text>
      </View>

      <FlatList
        data={purchaseItems}
        keyExtractor={(p) => p.id}
        contentContainerClassName="px-4 pt-3 pb-8 gap-2.5"
        onEndReached={() => {
          if (hasNextPage && !isFetchingNextPage) {
            fetchNextPage();
          }
        }}
        onEndReachedThreshold={0.4}
        ListFooterComponent={
          isFetchingNextPage ? (
            <View className="py-4 items-center justify-center">
              <ActivityIndicator size="small" color={settings?.primary_color || '#10b981'} />
            </View>
          ) : null
        }
        ListEmptyComponent={
          !isLoading ? (
            <View className="items-center justify-center py-16 px-6">
              <View className="h-18 w-18 rounded-full bg-muted items-center justify-center mb-3">
                <Icon as={ShoppingCart} size={36} className="text-muted-foreground" />
              </View>
              <Text className="text-lg font-bold text-foreground text-center">
                {query || filter !== 'all' ? t('purchases.noMatchingPurchases') : t('purchases.noPurchasesRecorded')}
              </Text>
              <Text className="text-xs text-muted-foreground text-center mt-1 mb-4">
                {query || filter !== 'all'
                  ? t('purchases.adjustFilterSub')
                  : t('purchases.recordPurchaseSub')}
              </Text>
              <Pressable
                onPress={() => router.push('/more/purchases/new')}
                className="px-5 py-2.5 rounded-2xl bg-primary active:scale-95"
              >
                <Text className="text-xs font-bold text-primary-foreground">{t('purchases.createPurchaseOrder')}</Text>
              </Pressable>
            </View>
          ) : null
        }
        renderItem={({ item }) => {
          const isVoided = item.status === 'voided';
          const isReceived = item.status === 'received';
          const isPartial = item.status === 'partial';

          return (
            <Pressable
              onPress={() => router.push(`/more/purchases/${item.id}`)}
              className="rounded-3xl border border-border bg-card p-4 shadow-sm active:scale-98"
            >
              <View className="flex-row items-center justify-between">
                <View className="flex-1 pr-2">
                  <Text className="font-bold text-base text-foreground" numberOfLines={1}>
                    {item.purchaseNumber}
                  </Text>
                  <Text className="text-xs font-medium text-muted-foreground mt-0.5" numberOfLines={1}>
                    {item.supplierName} · {format(item.createdAt, 'dd MMM, h:mm a')}
                  </Text>
                </View>

                <View className="gap-1 flex-row items-center">
                  <View className="items-end">
                    <Text className="font-extrabold text-base text-foreground">
                      {formatMoney(item.total, symbol)}
                    </Text>
                    <View
                      className={cn( 'rounded-full px-2 py-0.5 mt-0.5', isVoided ? 'bg-muted' : isReceived ? 'bg-primary/10' : isPartial ? 'bg-warning/10' : 'bg-destructive/10' )}
                    >
                      <Text
                        className={cn( 'text-[10px] font-bold', isVoided ? 'text-muted-foreground' : isReceived ? 'text-primary' : isPartial ? 'text-warning' : 'text-destructive' )}
                      >
                        {formatReceivingStatusBadgeText(item.status, t)}
                      </Text>
                    </View>
                  </View>
                  <Icon as={ChevronRight} size={18} className="text-muted-foreground" />
                </View>
              </View>
            </Pressable>
          );
        }}
      />
    </Screen>
  );
}
