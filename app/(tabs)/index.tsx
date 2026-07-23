import * as React from 'react';
import { useState, useCallback, useEffect } from 'react';
import { View, ScrollView, RefreshControl, Pressable } from 'react-native';
import { router } from 'expo-router';
import { useColorScheme } from 'nativewind';
import { useQueryClient } from '@tanstack/react-query';
import { ShoppingBag, Receipt, Package, AlertTriangle, Bell } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Card } from '@/components/ui/card';
import { CardSkeleton } from '@/components/shared/skeleton';
import { KpiCard } from '@/components/dashboard/kpi-card';
import { SalesTrendChart } from '@/components/dashboard/sales-trend-chart';
import { useDashboardKpis, useSevenDayTrend, useRecentActivity } from '@/hooks/useDashboard';
import { useLowStockProducts } from '@/hooks/useProducts';
import { useSettings } from '@/hooks/useSettings';
import { formatMoney } from '@/lib/currency';
import { formatDistanceToNow } from 'date-fns';
import { checkLowStockAndNotify } from '@/lib/notifications';

export default function DashboardScreen() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { data: settings } = useSettings();
  const symbol = settings?.currency_symbol ?? '₹';

  const kpis = useDashboardKpis();
  const trend = useSevenDayTrend();
  const activity = useRecentActivity();
  const lowStock = useLowStockProducts();

  useEffect(() => {
    checkLowStockAndNotify();
  }, []);
  const queryClient = useQueryClient();

  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    await queryClient.invalidateQueries({ queryKey: ['products'] });
    setRefreshing(false);
  }, [queryClient]);

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  return (
    <Screen>
      <ScrollView
        className="flex-1 px-4"
        contentContainerClassName="pb-8"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View className="flex-row items-center justify-between pt-2 pb-4">
          <View>
            <Text className="text-2xl font-bold text-neutral-900 dark:text-neutral-50">{settings?.business_name || 'ZynMobile'}</Text>
            <Text className="text-neutral-500 dark:text-neutral-400 text-sm">{today}</Text>
          </View>
          <Pressable
            onPress={() => router.push('/settings')}
            className="h-10 w-10 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-800"
          >
            <Bell size={18} color={isDark ? '#94a3b8' : '#64748b'} />
            {(lowStock.data?.length ?? 0) > 0 && (
              <View className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-danger" />
            )}
          </Pressable>
        </View>

        {kpis.isLoading ? (
          <View className="flex-row gap-3 mb-3">
            <CardSkeleton />
            <CardSkeleton />
          </View>
        ) : (
          <>
            <View className="flex-row gap-3 mb-3">
              <KpiCard
                label="Today's Sales"
                value={formatMoney(kpis.data?.todaySales ?? 0, symbol)}
                sublabel={`${kpis.data?.todaySalesCount ?? 0} transactions`}
                icon="sales"
              />
              <KpiCard
                label="Today's Expenses"
                value={formatMoney(kpis.data?.todayExpenses ?? 0, symbol)}
                sublabel={`${kpis.data?.todayExpensesCount ?? 0} entries`}
                tone="danger"
                icon="expenses"
              />
            </View>
            <View className="flex-row gap-3 mb-4">
              <KpiCard
                label="Gross Profit"
                value={formatMoney(kpis.data?.grossProfit ?? 0, symbol)}
                sublabel={`${(kpis.data?.grossMarginPct ?? 0).toFixed(0)}% margin`}
                tone="success"
                icon="profit"
              />
              <KpiCard
                label="Low Stock"
                value={String(kpis.data?.lowStockCount ?? 0)}
                sublabel="Tap to view"
                tone={kpis.data?.lowStockCount ? 'warning' : 'default'}
                icon="alert"
              />
            </View>
          </>
        )}

        {trend.data && <SalesTrendChart data={trend.data} currencySymbol={symbol} />}

        <Text className="text-lg font-semibold text-neutral-900 dark:text-neutral-50 mt-6 mb-3">Quick Actions</Text>
        <View className="flex-row gap-3 mb-6">
          <QuickAction
            icon={<ShoppingBag size={20} color={isDark ? '#60a5fa' : '#2563eb'} />}
            label="New Sale"
            onPress={() => router.push('/(tabs)/sales/new-walkin')}
          />
          <QuickAction
            icon={<Receipt size={20} color={isDark ? '#60a5fa' : '#2563eb'} />}
            label="Expense"
            onPress={() => router.push('/more/expenses/new')}
          />
          <QuickAction
            icon={<Package size={20} color={isDark ? '#60a5fa' : '#2563eb'} />}
            label="Product"
            onPress={() => router.push('/(tabs)/products/new')}
          />
        </View>

        <Text className="text-lg font-semibold text-neutral-900 dark:text-neutral-50 mb-3">Recent Activity</Text>
        <Card className="mb-6 p-4 md:p-5 gap-0 py-2">
          {activity.isLoading && <Text className="text-neutral-500 dark:text-neutral-400 py-2">Loading…</Text>}
          {activity.data?.length === 0 && (
            <Text className="text-neutral-500 dark:text-neutral-400 text-center py-4">No activity yet — record your first sale!</Text>
          )}
          {activity.data?.map((item, idx) => (
            <View
              key={item.id}
              className={
                idx < (activity.data?.length ?? 0) - 1
                  ? 'flex-row items-center justify-between py-3 border-b border-border dark:border-border-dark'
                  : 'flex-row items-center justify-between py-3'
              }
            >
              <View className="flex-1 pr-2">
                <Text className="font-medium text-neutral-900 dark:text-neutral-50" numberOfLines={1}>
                  {item.label}
                </Text>
                <Text className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                  {formatDistanceToNow(item.timestamp, { addSuffix: true })}
                </Text>
              </View>
              <Text className={item.kind === 'expense' ? 'text-danger font-semibold' : 'text-neutral-900 dark:text-neutral-50 font-semibold'}>
                {item.kind === 'expense' ? '-' : ''}
                {formatMoney(item.amount, symbol)}
              </Text>
            </View>
          ))}
        </Card>

        {(lowStock.data?.length ?? 0) > 0 && (
          <>
            <Text className="text-lg font-semibold text-neutral-900 dark:text-neutral-50 mb-3">Low Stock Alerts</Text>
            <Card className="mb-6 p-4 md:p-5 gap-0 py-2">
              {lowStock.data?.map((p, idx) => (
                <Pressable
                  key={p.id}
                  onPress={() => router.push(`/(tabs)/products/${p.id}`)}
                  className={
                    idx < (lowStock.data?.length ?? 0) - 1
                      ? 'flex-row items-center justify-between py-3 border-b border-border dark:border-border-dark'
                      : 'flex-row items-center justify-between py-3'
                  }
                >
                  <View className="flex-row items-center gap-2 flex-1 pr-2">
                    <AlertTriangle size={16} color="#d97706" />
                    <Text className="text-neutral-900 dark:text-neutral-50" numberOfLines={1}>{p.name}</Text>
                  </View>
                  <Text className="text-warning font-semibold">
                    {p.stockQuantity} {p.unit} left
                  </Text>
                </Pressable>
              ))}
            </Card>
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

function QuickAction({
  icon,
  label,
  onPress,
}: {
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className="flex-1 items-center rounded-card bg-white dark:bg-surface-dark border border-border dark:border-border-dark py-4 active:scale-95 transition-all shadow-sm shadow-black/5"
    >
      <View className="h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 mb-1.5">
        {icon}
      </View>
      <Text className="text-neutral-900 dark:text-neutral-50 text-xs font-semibold">{label}</Text>
    </Pressable>
  );
}
