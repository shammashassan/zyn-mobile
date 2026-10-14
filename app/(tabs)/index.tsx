import * as React from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useColorScheme } from 'nativewind';
import { useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import {
  AlertTriangle,
  ArrowUpRight,
  Bell,
  ChevronRight,
  Package,
  Receipt,
  ShoppingBag,
  Sparkles,
  TrendingUp,
} from 'lucide-react-native';
import { formatDistanceToNow } from 'date-fns';
import { enUS, ar, hi, enIN } from 'date-fns/locale';
import { CardSkeleton } from '@/components/shared/skeleton';
import { Screen } from '@/components/shared/screen';
import { useRoleStore } from '@/stores/roleStore';
import { OwnerPinModal } from '@/components/shared/owner-pin-modal';
import { SalesTrendChart } from '@/components/dashboard/sales-trend-chart';
import { getDashboardHealth } from '@/components/dashboard/dashboard-health';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';

import { useDashboardKpis, useRecentActivity, useSevenDayTrend } from '@/hooks/useDashboard';
import { useTranslation } from '@/lib/i18n';
import { useLowStockProducts } from '@/hooks/useProducts';
import { useSettings } from '@/hooks/useSettings';
import { formatMoney } from '@/lib/currency';
import { checkLowStockAndNotify } from '@/lib/notifications';
import { cn } from '@/lib/utils';

const dateFnsLocales: Record<string, any> = {
  en: enUS,
  ml: enIN, // Fallback since Malayalam is not in date-fns by default
  hi: hi,
  ar: ar,
};

const styles = StyleSheet.create({
  revenueHero: {
    borderRadius: 28,
    marginBottom: 20,
    overflow: 'hidden',
    padding: 20,
  },
});

export default function DashboardScreen() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { data: settings } = useSettings();
  const symbol = settings?.currency_symbol ?? '₹';
  const kpis = useDashboardKpis();
  const trend = useSevenDayTrend();
  const activity = useRecentActivity();
  const lowStock = useLowStockProducts();
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const { t, language } = useTranslation();
  const { isCashierMode, isOwnerUnlocked } = useRoleStore();
  const isRestricted = isCashierMode && !isOwnerUnlocked;
  const [pinModalVisible, setPinModalVisible] = useState(false);
  const [pendingTarget, setPendingTarget] = useState<string | null>(null);

  useEffect(() => {
    checkLowStockAndNotify();
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    await queryClient.invalidateQueries({ queryKey: ['products'] });
    setRefreshing(false);
  }, [queryClient]);

  const localeMap: Record<string, string> = {
    en: 'en-US',
    ml: 'ml-IN',
    hi: 'hi-IN',
    ar: 'ar-AE',
  };

  const today = new Date().toLocaleDateString(localeMap[language] || 'en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  const health = useMemo(
    () =>
      getDashboardHealth({
        grossMarginPct: kpis.data?.grossMarginPct ?? 0,
        lowStockCount: kpis.data?.lowStockCount ?? 0,
        outOfStockCount: lowStock.data?.filter((p) => p.stockQuantity === 0).length ?? 0,
        todayExpenses: kpis.data?.todayExpenses ?? 0,
        todaySales: kpis.data?.todaySales ?? 0,
        t,
      }),
    [kpis.data, lowStock.data, t, language],
  );

  return (
    <Screen>
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-4 pb-28"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={isDark ? '#34d399' : '#059669'} />}
      >
        <View className="flex-row items-center justify-between pt-2 pb-3">
          <View className="flex-1 pr-3">
            <Text className="text-[21px] leading-6 font-extrabold text-foreground" numberOfLines={1} adjustsFontSizeToFit>
              {settings?.business_name || 'ZynMobile'}
            </Text>
            <Text className="mt-0.5 text-xs leading-4 text-muted-foreground" numberOfLines={1}>{today}</Text>
          </View>
          <Button
            variant="outline"
            size="icon"
            accessibilityRole="button"
            accessibilityLabel={t('dashboard.systemNotifications')}
            onPress={() => router.push('/notifications')}
          >
            <Icon as={Bell} size={18} />
            {(lowStock.data?.length ?? 0) > 0 && <View className="absolute right-2.5 top-2.5 h-2.5 w-2.5 rounded-full border-2 border-card bg-danger" />}
          </Button>
        </View>

        {kpis.isLoading ? (
          <DashboardLoadingState />
        ) : (
          <>
            <LinearGradient
              colors={isDark ? ['#064e3b', '#022c22', '#070a0f'] : ['#047857', '#065f46', '#022c22']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.revenueHero}
            >
              <View className="absolute -right-10 -top-12 h-40 w-40 rounded-full bg-white/10" />
              <View className="absolute -left-10 -bottom-16 h-36 w-36 rounded-full bg-white/10" />
              <View className="flex-row items-center justify-between">
                <Text className="text-white/80 text-sm font-medium">{t('dashboard.todaysRevenue')}</Text>
                <View className="flex-row items-center gap-1 rounded-full bg-white/10 px-2.5 py-1">
                  <Icon as={TrendingUp} size={13} className="text-white/80" />
                  <Text className="text-white/80 text-xs font-semibold">{t('dashboard.live')}</Text>
                </View>
              </View>
              <Text className="text-white text-[35px] leading-[42px] font-bold tracking-tight mt-2" numberOfLines={1}>
                {formatMoney(kpis.data?.todaySales ?? 0, symbol)}
              </Text>
              <View className="mt-5 flex-row items-end justify-between">
                <View>
                  <Text className="text-white/80 text-xs">{t('dashboard.transactionsToday', { count: kpis.data?.todaySalesCount ?? 0 })}</Text>
                  <Text className="text-white font-semibold text-sm mt-1">{health.label}</Text>
                </View>
                <View className="rounded-2xl bg-white/10 px-3 py-2">
                  <Text className="text-white/80 text-[10px] uppercase tracking-wider">
                    {isRestricted ? t('dashboard.transactions') : t('dashboard.margin')}
                  </Text>
                  <Text className="text-white font-bold text-base">
                    {isRestricted ? (kpis.data?.todaySalesCount ?? 0) : `${(kpis.data?.grossMarginPct ?? 0).toFixed(0)}%`}
                  </Text>
                </View>
              </View>
            </LinearGradient>

            <View className="flex-row gap-3 mb-5">
              <SnapshotMetric
                label={isRestricted ? t('dashboard.transactions') : t('dashboard.grossProfit')}
                value={isRestricted ? String(kpis.data?.todaySalesCount ?? 0) : formatMoney(kpis.data?.grossProfit ?? 0, symbol)}
                subtext={isRestricted ? t('dashboard.transactionsToday', { count: kpis.data?.todaySalesCount ?? 0 }) : t('dashboard.grossMargin', { rate: (kpis.data?.grossMarginPct ?? 0).toFixed(0) })}
                tone="success"
              />
              <SnapshotMetric
                label={t('dashboard.expenses')}
                value={formatMoney(kpis.data?.todayExpenses ?? 0, symbol)}
                subtext={t('dashboard.recordsLogged', { count: kpis.data?.todayExpensesCount ?? 0 })}
                tone="danger"
              />
            </View>
          </>
        )}

        <SectionHeader eyebrow={t('dashboard.priorityQueue')} title={t('dashboard.whatNeedsYouNow')} />
        <View className="rounded-3xl border border-border bg-card p-4 mb-5">
          <View className="flex-row items-center">
            <View className={health.tone === 'warning' ? 'h-11 w-11 rounded-2xl items-center justify-center bg-warning/10' : 'h-11 w-11 rounded-2xl items-center justify-center bg-primary/10'}>
              {health.tone === 'warning' ? (
                <Icon as={AlertTriangle} size={20} className="text-warning" />
              ) : (
                <Icon as={TrendingUp} size={20} className="text-primary" />
              )}
            </View>
            <View className="flex-1 ml-3 pr-2">
              <Text className="font-bold text-foreground">{health.label}</Text>
              <Text className="text-sm text-muted-foreground mt-0.5">{health.detail}</Text>
            </View>
            {health.action === 'review-stock' && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('dashboard.stockWatchlist')}
                onPress={() => router.push('/(tabs)/products')}
                className="h-11 w-11 items-center justify-center rounded-2xl bg-warning/10 active:scale-95"
              >
                <Icon as={ChevronRight} size={19} className="text-warning" />
              </Pressable>
            )}
          </View>
        </View>

        {trend.data && <SalesTrendChart data={trend.data} currencySymbol={symbol} />}

        <SectionHeader eyebrow={t('dashboard.quickLaunch')} title={t('dashboard.startSomething')} className="mt-7" />
        <View className="flex-row gap-3 mb-7">
          <QuickAction
            featured
            icon={<Icon as={ShoppingBag} size={22} className="text-primary-foreground" />}
            label={t('dashboard.newSale')}
            description={t('dashboard.openPOS')}
            onPress={() => router.push('/(tabs)/sales/new-walkin')}
          />
          <View className="flex-1 gap-3">
            <QuickAction
              icon={<Icon as={Package} size={18} className="text-primary" />}
              label={t('dashboard.product')}
              onPress={() => {
                if (isRestricted) {
                  setPendingTarget('/(tabs)/products/new');
                  setPinModalVisible(true);
                } else {
                  router.push('/(tabs)/products/new');
                }
              }}
            />
            <QuickAction icon={<Icon as={Receipt} size={18} className="text-primary" />} label={t('dashboard.expense')} onPress={() => router.push('/(tabs)/more/expenses/new')} />
          </View>
        </View>

        <SectionHeader eyebrow={t('dashboard.liveActivity')} title={t('dashboard.recentMovement')} />
        <View className="rounded-3xl border border-border bg-card overflow-hidden">
          {activity.isLoading && <Text className="px-4 py-6 text-muted-foreground">{t('general.loading')}</Text>}
          {activity.data?.length === 0 && (
            <View className="items-center px-6 py-9">
              <View className="h-12 w-12 items-center justify-center rounded-2xl bg-primary/10">
                <Icon as={ShoppingBag} size={20} className="text-primary" />
              </View>
              <Text className="font-semibold text-foreground mt-3">{t('dashboard.yourDayStartsHere')}</Text>
              <Text className="text-sm text-center text-muted-foreground mt-1">{t('dashboard.recordFirstSale')}</Text>
            </View>
          )}
          {activity.data?.map((item, index) => (
            <View key={item.id} className={index < (activity.data?.length ?? 0) - 1 ? 'mx-4 flex-row items-center py-4 border-b border-border' : 'mx-4 flex-row items-center py-4'}>
              <View className={item.kind === 'expense' ? 'h-9 w-9 rounded-xl bg-destructive/10 items-center justify-center' : 'h-9 w-9 rounded-xl bg-primary/10 items-center justify-center'}>
                {item.kind === 'expense' ? (
                  <Icon as={Receipt} size={16} className="text-destructive" />
                ) : (
                  <Icon as={ArrowUpRight} size={16} className="text-primary" />
                )}
              </View>
              <View className="flex-1 ml-3 pr-2">
                <Text className="font-semibold text-sm text-foreground" numberOfLines={1}>{item.label}</Text>
                <Text className="text-xs text-muted-foreground mt-0.5">{formatDistanceToNow(item.timestamp, { addSuffix: true, locale: dateFnsLocales[language] || enUS })}</Text>
              </View>
              <Text className={item.kind === 'expense' ? 'font-bold text-destructive' : 'font-bold text-foreground'}>
                {item.kind === 'expense' ? '−' : '+'}{formatMoney(item.amount, symbol)}
              </Text>
            </View>
          ))}
        </View>

        {(lowStock.data?.length ?? 0) > 0 && (
          <>
            <SectionHeader eyebrow={t('dashboard.inventoryHealth')} title={t('dashboard.stockWatchlist')} className="mt-7" />
            <View className="rounded-3xl border border-border bg-card shadow-sm overflow-hidden">
              {lowStock.data?.map((product, index) => {
                const isOutOfStock = product.stockQuantity === 0;
                return (
                  <Pressable
                    key={product.id}
                    accessibilityRole="button"
                    accessibilityLabel={product.name}
                    onPress={() => router.push(`/(tabs)/products/${product.id}`)}
                    className={index < (lowStock.data?.length ?? 0) - 1 ? 'mx-4 flex-row items-center py-3.5 border-b border-border active:opacity-70' : 'mx-4 flex-row items-center py-3.5 active:opacity-70'}
                  >
                    <View className={isOutOfStock ? 'h-9 w-9 items-center justify-center rounded-xl bg-destructive/10' : 'h-9 w-9 items-center justify-center rounded-xl bg-warning/10'}>
                      <Icon
                        as={Package}
                        size={17}
                        className={isOutOfStock ? 'text-destructive' : 'text-warning'}
                      />
                    </View>
                    <Text className="ml-3 flex-1 font-semibold text-foreground" numberOfLines={1}>
                      {product.name}
                    </Text>
                    <View className={isOutOfStock ? 'rounded-full bg-destructive/10 px-2.5 py-1 mr-2' : 'rounded-full bg-warning/10 px-2.5 py-1 mr-2'}>
                      <Text className={isOutOfStock ? 'text-xs font-bold text-destructive' : 'text-xs font-bold text-warning'}>
                        {isOutOfStock ? t('dashboard.outOfStock') : `${product.stockQuantity} ${product.unit}`}
                      </Text>
                    </View>
                    <Icon
                      as={ChevronRight}
                      size={17}
                      className="text-muted-foreground"
                    />
                  </Pressable>
                );
              })}
            </View>
          </>
        )}
      </ScrollView>

      <OwnerPinModal
        visible={pinModalVisible}
        onClose={() => {
          setPinModalVisible(false);
          setPendingTarget(null);
        }}
        onSuccess={() => {
          setPinModalVisible(false);
          if (pendingTarget) {
            const target = pendingTarget;
            setPendingTarget(null);
            router.push(target as any);
          }
        }}
        title={t('settings.enterOwnerPin')}
        subtitle={t('settings.cashierModeSub')}
      />
    </Screen>
  );
}

function DashboardLoadingState() {
  return (
    <>
      {/* Revenue hero */}
      <View className="h-[152px] rounded-[28px] bg-muted mb-3" />
      {/* Snapshot metrics */}
      <View className="flex-row gap-3 mb-5">
        <CardSkeleton />
        <CardSkeleton />
      </View>
      {/* Priority card */}
      <View className="h-16 rounded-3xl bg-muted mb-5" />
      {/* Trend chart */}
      <View className="h-40 rounded-3xl bg-muted mb-5" />
      {/* Quick actions */}
      <View className="flex-row gap-3 mb-7">
        <View className="flex-1 h-[150px] rounded-3xl bg-muted" />
        <View className="flex-1 gap-3">
          <View className="h-[69px] rounded-3xl bg-muted" />
          <View className="h-[69px] rounded-3xl bg-muted" />
        </View>
      </View>
      {/* Recent activity */}
      <View className="h-[180px] rounded-3xl bg-muted" />
    </>
  );
}

function SectionHeader({ eyebrow, title, className = '' }: { eyebrow: string; title: string; className?: string }) {
  return (
    <View className={`mb-3 ${className}`}>
      <Text className="text-[10px] font-bold uppercase tracking-[1.5px] text-muted-foreground">{eyebrow}</Text>
      <Text className="text-xl font-bold tracking-tight text-foreground mt-0.5">{title}</Text>
    </View>
  );
}

function SnapshotMetric({
  label,
  value,
  subtext,
  tone,
}: {
  label: string;
  value: string;
  subtext?: string;
  tone: 'success' | 'danger';
}) {
  const isSuccess = tone === 'success';
  return (
    <View
      className={cn( 'flex-1 rounded-[24px] p-4 border', isSuccess ? 'border-primary/25 bg-primary/10' : 'border-destructive/25 bg-destructive/10' )}
    >
      <View className="flex-row items-center justify-between">
        <Text className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
          {label}
        </Text>
        <View
          className={cn( 'h-7 w-7 items-center justify-center rounded-xl', isSuccess ? 'bg-primary/20' : 'bg-destructive/20' )}
        >
          {isSuccess ? (
            <Icon as={TrendingUp} size={14} className="text-primary" />
          ) : (
            <Icon as={Receipt} size={14} className="text-destructive" />
          )}
        </View>
      </View>

      <Text
        className="text-[19px] font-bold tracking-tight text-foreground mt-2"
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </Text>

      {subtext && (
        <Text
          className={cn( 'text-[11px] font-medium mt-1', isSuccess ? 'text-primary' : 'text-destructive' )}
          numberOfLines={1}
        >
          {subtext}
        </Text>
      )}
    </View>
  );
}

function QuickAction({
  icon,
  label,
  description,
  featured = false,
  onPress,
}: {
  icon: React.ReactNode;
  label: string;
  description?: string;
  featured?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className={featured ? 'flex-1 min-h-[150px] justify-between rounded-3xl bg-primary p-4 active:scale-[0.98]' : 'flex-1 min-h-[69px] flex-row items-center rounded-3xl border border-border bg-card px-3 active:scale-[0.98]'}
    >
      <View className={featured ? 'h-11 w-11 items-center justify-center rounded-2xl bg-white/15' : 'h-9 w-9 items-center justify-center rounded-xl bg-primary/10'}>{icon}</View>
      <View className={featured ? '' : 'ml-2 flex-1'}>
        <Text className={featured ? 'font-bold text-primary-foreground text-lg' : 'font-bold text-sm text-foreground'}>{label}</Text>
        {description && <Text className="text-xs text-primary-foreground/80 mt-0.5">{description}</Text>}
      </View>
    </Pressable>
  );
}
