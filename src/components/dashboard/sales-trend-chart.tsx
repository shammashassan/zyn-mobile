import * as React from 'react';
import { useState } from 'react';
import { View, TouchableOpacity, StyleSheet, Text } from 'react-native';
import { useColorScheme } from 'nativewind';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { DayTrendPoint } from '@/repositories/dashboard.repo';
import { formatMoneyCompact } from '@/lib/currency';
import { useTranslation } from '@/lib/i18n';
// Import chart via a plain JS module that bypasses NativeWind's JSX transform.
// This prevents react-native-css-interop from wrapping gifted-charts' internal
// Pressable/TouchableOpacity — which caused "Couldn't find a navigation context"
// errors on re-renders triggered by state changes in this component.
import { BarChartWrapper } from './bar-chart-wrapper';

type Metric = 'revenue' | 'profit' | 'expenses';

const METRIC_COLOR: Record<Metric, string> = {
  revenue: '#059669',
  profit: '#16a34a',
  expenses: '#dc2626',
};

const styles = StyleSheet.create({
  tabActive: {
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  tabInactive: {
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  tooltipContainer: {
    backgroundColor: '#171717',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginTop: -32,
  },
  tooltipText: {
    color: '#ffffff',
    fontSize: 12,
  },
});

export function SalesTrendChart({
  data,
  currencySymbol,
}: {
  data: DayTrendPoint[];
  currencySymbol: string;
}) {
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const [metric, setMetric] = useState<Metric>('revenue');

  const metricLabel: Record<Metric, string> = {
    revenue: t('dashboard.revenue'),
    profit: t('dashboard.profit'),
    expenses: t('dashboard.expenses'),
  };

  const barData = data.map((point) => ({
    value: Math.max(0, point[metric]),
    label: point.label,
    frontColor: METRIC_COLOR[metric],
  }));

  const max = Math.max(...barData.map((b) => b.value), 1);

  return (
    <Card className="overflow-hidden p-4">
      <View className="flex-col gap-2 mb-3">
        <Text className="text-base font-bold text-foreground" numberOfLines={1}>
          {t('dashboard.sevenDayTrend')}
        </Text>
        <View className="flex-row flex-wrap rounded-2xl bg-muted p-1 self-start">
          {(['revenue', 'profit', 'expenses'] as Metric[]).map((m) => (
            <TouchableOpacity
              key={m}
              activeOpacity={0.7}
              onPress={() => setMetric(m)}
              // No className — using StyleSheet to avoid NativeWind's cssInterop
              // wrapping this TouchableOpacity (which triggers useNavigation internally)
              style={[
                metric === m ? styles.tabActive : styles.tabInactive,
                metric === m
                  ? { backgroundColor: isDark ? '#1e293b' : '#ffffff' }
                  : { backgroundColor: 'transparent' },
              ]}
            >
              <Text
                style={[
                  { fontSize: 12, lineHeight: 16 },
                  metric === m
                    ? { fontWeight: '700', color: isDark ? '#34d399' : '#059669' }
                    : { color: isDark ? '#d4d4d8' : '#52525b' }
                ]}
              >
                {metricLabel[m]}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
      <View className="overflow-hidden pt-2">
        {/*
         * BarChartWrapper is a plain-JS module that avoids NativeWind's jsxImportSource.
         * This means the chart's internal TouchableOpacity / Pressable components are
         * NOT wrapped by cssInterop, preventing the navigation context crash.
         * The renderTooltip function also returns plain RN views (no className) for the same reason.
         */}
        <BarChartWrapper
          data={barData}
          height={160}
          barWidth={20}
          spacing={16}
          initialSpacing={10}
          endSpacing={10}
          roundedTop
          maxValue={max * 1.2}
          noOfSections={3}
          rulesColor={isDark ? '#334155' : '#e2e8f0'}
          rulesType="solid"
          dashGap={0}
          xAxisColor={isDark ? '#334155' : '#e2e8f0'}
          yAxisColor="transparent"
          yAxisTextStyle={{ color: isDark ? '#cbd5e1' : '#64748b', fontSize: 10 }}
          xAxisLabelTextStyle={{ color: isDark ? '#cbd5e1' : '#64748b', fontSize: 10 }}
          renderTooltip={(item: { value: number }) => (
            // Plain StyleSheet styles — no className — to avoid NativeWind interop
            // on components rendered inside the chart's internal tree
            <View style={styles.tooltipContainer}>
              <Text style={styles.tooltipText}>
                {formatMoneyCompact(item.value, currencySymbol)}
              </Text>
            </View>
          )}
        />
      </View>
    </Card>
  );
}
