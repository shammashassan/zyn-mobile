import * as React from 'react';
import { useMemo, useState } from 'react';
import { ActivityIndicator, View, FlatList, Pressable, ScrollView } from 'react-native';
import { router, type Href } from 'expo-router';
import { Plus, Receipt, ChevronRight, TrendingDown, Search, X } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Input } from '@/components/ui/input';
import { Icon } from '@/components/ui/icon';
import { useInfiniteExpenses, useExpenses, useExpenseCategories } from '@/hooks/useExpenses';
import { useSettings } from '@/hooks/useSettings';
import { useTranslation } from '@/lib/i18n';
import { getCategoryIcon } from '@/lib/category-icons';
import { formatMoney } from '@/lib/currency';
import { format } from 'date-fns';
import { calculateExpenseTotals } from '@/components/expenses/expense-summary';
import { PageHeader } from '@/components/shared/page-header';
import { StatCard, StatGroup } from '@/components/shared/stat-card';

export default function ExpensesIndex() {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);

  const queryParams = useMemo(
    () => ({
      search: search.trim() || undefined,
      categoryId: selectedCategoryId || undefined,
    }),
    [search, selectedCategoryId]
  );

  const {
    data,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useInfiniteExpenses(queryParams, 30);

  const { data: allExpenses } = useExpenses();
  const { data: categories } = useExpenseCategories();
  const { data: settings } = useSettings();
  const symbol = settings?.currency_symbol ?? '₹';

  const expenseItems = useMemo(
    () => data?.pages.flatMap((page) => page.items) ?? [],
    [data]
  );

  const totalCount = data?.pages[0]?.totalCount ?? expenseItems.length;
  const totals = calculateExpenseTotals(allExpenses ?? []);

  return (
    <Screen>
      <PageHeader
        title={t('expenses.title')}
        subtitle={t('expenses.loggedRecords', { count: totals.totalExpenses })}
        showBack
        onBack={() => router.navigate('/(tabs)/more')}
        actionIcon={Plus}
        onAction={() => router.push('/more/expenses/new')}
        actionLabel={t('expenses.logExpense')}
      />

      <View className="px-4 pt-1">
        <Text className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground mb-2">
          {t('expenses.outflowMetrics')}
        </Text>
      </View>

      <StatGroup className="py-0 mb-3">
        <StatCard
          label={t('expenses.totalOutflow')}
          value={formatMoney(totals.totalAmount, symbol)}
          icon={TrendingDown}
          tone="danger"
        />
        <StatCard
          label={t('expenses.avgPerRecord')}
          value={formatMoney(totals.averageAmount, symbol)}
          icon={Receipt}
          tone="neutral"
        />
      </StatGroup>

      {/* Search & Categories */}
      <View className="px-4 mb-3">
        <Text className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground mb-2">
          {t('expenses.searchAndCategories')}
        </Text>

        <View className="flex-row items-center rounded-2xl border border-border bg-card px-3 shadow-sm mb-2.5">
          <Icon as={Search} size={16} className="text-muted-foreground" />
          <Input
            accessibilityLabel={t('expenses.searchAndCategories')}
            placeholder={t('expenses.searchPlaceholder')}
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

        {/* Category Tabs */}
        {categories && categories.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View className="flex-row items-center gap-2">
              <Pressable
                onPress={() => setSelectedCategoryId(null)}
                className={
                  selectedCategoryId === null
                    ? 'min-h-9 rounded-xl bg-primary px-3.5 flex-row items-center justify-center active:scale-95'
                    : 'min-h-9 rounded-xl border border-border bg-card px-3.5 flex-row items-center justify-center active:scale-95'
                }
              >
                <Text
                  className={
                    selectedCategoryId === null
                      ? 'text-xs font-bold text-primary-foreground'
                      : 'text-xs font-bold text-muted-foreground'
                  }
                >
                  {t('expenses.allCategories')}
                </Text>
              </Pressable>

              {categories.map((cat) => {
                const isSelected = selectedCategoryId === cat.id;
                return (
                  <Pressable
                    key={cat.id}
                    onPress={() => setSelectedCategoryId(cat.id)}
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
                      {cat.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        )}
      </View>

      <View className="px-4 pt-1 pb-1">
        <Text className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
          {t('expenses.logRecords', { count: totalCount })}
        </Text>
      </View>

      {/* Expenses Log List */}
      <FlatList
        data={expenseItems}
        keyExtractor={(e) => e.id}
        contentContainerClassName="px-4 pt-2 pb-8 gap-2.5"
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
                <Icon as={Receipt} size={36} className="text-muted-foreground" />
              </View>
              <Text className="text-lg font-bold text-foreground text-center">
                {search || selectedCategoryId ? t('expenses.noMatchingExpenses') : t('expenses.noExpensesLogged')}
              </Text>
              <Text className="text-xs text-muted-foreground text-center mt-1 mb-4">
                {search || selectedCategoryId
                  ? t('expenses.noMatchingSub')
                  : t('expenses.noExpensesSub')}
              </Text>
              <Pressable
                onPress={() => router.push('/more/expenses/new')}
                className="px-5 py-2.5 rounded-2xl bg-primary active:scale-95"
              >
                <Text className="text-xs font-bold text-primary-foreground">{t('expenses.logNewExpense')}</Text>
              </Pressable>
            </View>
          ) : null
        }
        renderItem={({ item }) => {
          const category = categories?.find((c) => c.id === item.categoryId);
          const CategoryIcon = getCategoryIcon(category?.icon);

          return (
            <Pressable
              onPress={() => router.push(`/more/expenses/${item.id}` as Href)}
              className="rounded-3xl border border-border bg-card p-4 shadow-sm active:scale-98"
            >
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-3 flex-1 pr-2">
                  <View className="h-11 w-11 rounded-2xl bg-primary/10 items-center justify-center">
                    <Icon as={CategoryIcon} size={18} className="text-primary" />
                  </View>

                  <View className="flex-1">
                    <Text className="font-bold text-base text-foreground" numberOfLines={1}>
                      {item.description}
                    </Text>
                    <Text className="text-xs font-medium text-muted-foreground mt-0.5" numberOfLines={1}>
                      {category?.name ?? t('expenses.generalExpense')} · {format(item.date, 'dd MMM yyyy')} · <Text className="capitalize text-muted-foreground">{item.paymentMethod}</Text>
                    </Text>
                  </View>
                </View>

                <View className="flex-row items-center gap-2">
                  <Text className="font-extrabold text-base text-destructive">
                    -{formatMoney(item.amount, symbol)}
                  </Text>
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
