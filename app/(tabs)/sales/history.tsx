import * as React from 'react';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import {
  ArrowUpRight,
  ChevronRight,
  Filter,
  Receipt,
  Search,
  X,
  ShoppingBag,
  Building2,
  SlidersHorizontal,
} from 'lucide-react-native';
import { useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';

import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Badge } from '@/components/ui/badge';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/shared/page-header';
import { StatCard, StatGroup } from '@/components/shared/stat-card';
import { useInfiniteSales, useSales } from '@/hooks/useSales';
import { useSettings } from '@/hooks/useSettings';
import { formatMoney } from '@/lib/currency';

import { useTranslation } from '@/lib/i18n';

type SaleFilter = 'all' | 'walkin' | 'b2b';

export default function SalesHistory() {
  const { t } = useTranslation();
  const [filter, setFilter] = useState<SaleFilter>('all');
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const { data: settings } = useSettings();
  const symbol = settings?.currency_symbol ?? '₹';
  const queryClient = useQueryClient();

  const queryParams = useMemo(
    () => ({
      type: filter === 'all' ? undefined : filter,
      search: search.trim() || undefined,
    }),
    [filter, search]
  );

  const {
    data,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useInfiniteSales(queryParams, 30);

  const { data: allSalesForTotals } = useSales(queryParams);

  useFocusEffect(
    useCallback(() => {
      queryClient.invalidateQueries({ queryKey: ['sales'] });
    }, [queryClient]),
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await queryClient.invalidateQueries({ queryKey: ['sales'] });
    setRefreshing(false);
  }, [queryClient]);

  const salesItems = useMemo(
    () => data?.pages.flatMap((page) => page.items) ?? [],
    [data]
  );

  const totalCount = data?.pages[0]?.totalCount ?? salesItems.length;
  const totalRevenue = useMemo(
    () => (allSalesForTotals ?? []).reduce((sum, sale) => sum + sale.total, 0),
    [allSalesForTotals]
  );

  const filterTabs: { key: SaleFilter; label: string; icon: any }[] = [
    { key: 'all', label: t('sales.allSales'), icon: Receipt },
    { key: 'walkin', label: t('sales.walkIn'), icon: ShoppingBag },
    { key: 'b2b', label: t('sales.invoices'), icon: Building2 },
  ];

  return (
    <Screen>
      <PageHeader
        title={t('sales.salesHistoryTitle')}
        subtitle={t('sales.salesHistorySubtitle')}
        showBack
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/sales'))}
      />

      <View className="px-4 pt-1">
        <Text className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground mb-2">
          {t('sales.revenueSummary')}
        </Text>
      </View>

      <StatGroup className="py-0 mb-3">
        <StatCard
          label={t('sales.totalRevenue')}
          value={formatMoney(totalRevenue, symbol)}
          icon={ArrowUpRight}
          tone="success"
        />
        <StatCard
          label={t('sales.transactions')}
          value={t('sales.salesCount', { count: totalCount })}
          icon={Receipt}
          tone="primary"
        />
      </StatGroup>

      <View className="px-4 mb-3">
        <Text className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground mb-2">
          {t('sales.searchAndFilters')}
        </Text>

        {/* Search Bar */}
        <View className="flex-row items-center rounded-2xl border border-border bg-card px-3 shadow-sm mb-2.5">
          <Icon as={Search} size={16} className="text-muted-foreground" />
          <Input
            accessibilityLabel={t('sales.searchSalesAccessLabel')}
            placeholder={t('sales.searchSalesPlaceholder')}
            value={search}
            onChangeText={setSearch}
            className="border-0 bg-transparent flex-1 h-11 text-sm font-medium shadow-none"
          />
          {search ? (
            <Pressable onPress={() => setSearch('')} className="p-1">
              <Icon as={X} size={16} className="text-muted-foreground" />
            </Pressable>
          ) : null}
        </View>

        {/* Purchase-Style Filter Tabs */}
        <View className="flex-row items-center gap-2">
          <View className="h-9 w-9 items-center justify-center rounded-xl bg-muted">
            <Icon as={SlidersHorizontal} size={15} className="text-muted-foreground" />
          </View>
          <View className="flex-row items-center gap-2 flex-1">
            {filterTabs.map((tab) => {
              const isSelected = filter === tab.key;
              const TabIcon = tab.icon;
              return (
                <Pressable
                  key={tab.key}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => setFilter(tab.key)}
                  className={
                    isSelected
                      ? 'min-h-9 rounded-xl bg-primary px-3.5 flex-row items-center gap-1.5 justify-center active:scale-95 flex-1'
                      : 'min-h-9 rounded-xl border border-border bg-card px-3.5 flex-row items-center gap-1.5 justify-center active:scale-95 flex-1'
                  }
                >
                  <Icon
                    as={TabIcon}
                    size={14}
                    className={isSelected ? 'text-primary-foreground' : 'text-muted-foreground'}
                  />
                  <Text
                    className={
                      isSelected
                        ? 'text-xs font-bold text-primary-foreground'
                        : 'text-xs font-bold text-muted-foreground'
                    }
                  >
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

      <View className="px-4 pt-1 pb-1">
        <Text className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
          {t('sales.completedTransactionsCount', { count: totalCount })}
        </Text>
      </View>

      <FlatList
        data={salesItems}
        keyExtractor={(item) => item.id}
        contentContainerClassName="px-4 pt-2 pb-28"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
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
        ListEmptyComponent={!isLoading ? <SalesEmptyState filter={filter} search={search} /> : null}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Open ${item.saleNumber}`}
            onPress={() => router.push(`/(tabs)/sales/${item.id}`)}
            className="mb-3 rounded-3xl border border-border bg-card p-4 active:scale-[0.99] shadow-sm"
          >
            <View className="flex-row items-center">
              <View
                className={
                  item.status === 'credit'
                    ? 'h-11 w-11 items-center justify-center rounded-2xl bg-warning/10'
                    : 'h-11 w-11 items-center justify-center rounded-2xl bg-primary/10'
                }
              >
                <Icon
                  as={Receipt}
                  size={19}
                  className={item.status === 'credit' ? 'text-warning' : 'text-primary'}
                />
              </View>
              <View className="ml-3 flex-1 pr-1">
                <View className="flex-row justify-between items-start mb-1 gap-2">
                  <Text className="font-bold text-base text-foreground flex-1">
                    {item.saleNumber}
                  </Text>
                  <Text className="font-extrabold text-base text-foreground shrink-0">
                    {formatMoney(item.total, symbol)}
                  </Text>
                </View>
                
                <View className="flex-row justify-between items-center gap-2">
                  <Text className="text-xs text-muted-foreground flex-1">
                    {item.customerName === 'Walk-in' ? t('sales.walkInCustomer') : item.customerName} · {format(item.createdAt, 'MMM dd, h:mm a')}
                  </Text>
                  <Badge
                    variant={item.status === 'completed' ? 'success' : item.status === 'credit' ? 'warning' : 'danger'}
                    className="shrink-0"
                  >
                    <Text className="text-[10px] font-bold capitalize">
                      {item.status === 'completed'
                        ? t('sales.statusCompleted')
                        : item.status === 'credit'
                        ? t('sales.statusCredit')
                        : t('sales.statusRefunded')}
                    </Text>
                  </Badge>
                </View>
              </View>
              <Icon as={ChevronRight} size={18} className="ml-2 text-muted-foreground" />
            </View>
          </Pressable>
        )}
      />
    </Screen>
  );
}

function SalesEmptyState({ filter, search }: { filter: SaleFilter; search?: string }) {
  const { t } = useTranslation();

  const filterLabelMap: Record<SaleFilter, string> = {
    all: t('sales.allSales'),
    walkin: t('sales.walkIn'),
    b2b: t('sales.invoices'),
  };

  return (
    <View className="items-center px-6 py-12">
      <View className="h-12 w-12 items-center justify-center rounded-2xl bg-primary-light ">
        <Icon as={Receipt} size={22} className="text-primary" />
      </View>
      <Text className="mt-3 font-bold text-foreground">
        {search
          ? t('sales.noMatchingSales')
          : filter === 'all'
          ? t('sales.noSalesHistoryYet')
          : t('sales.noFilteredSalesFound', { filter: filterLabelMap[filter] })}
      </Text>
      <Text className="mt-1 text-center text-xs text-muted-foreground max-w-[260px]">
        {search
          ? t('sales.adjustSearchPrompt')
          : t('sales.emptyHistoryPrompt')}
      </Text>
    </View>
  );
}
