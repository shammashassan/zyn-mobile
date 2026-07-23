import * as React from 'react';
import { useState } from 'react';
import { View, Pressable } from 'react-native';
import { BarChart } from 'react-native-gifted-charts';
import { useColorScheme } from 'nativewind';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import type { DayTrendPoint } from '@/repositories/dashboard.repo';
import { formatMoneyCompact } from '@/lib/currency';

type Metric = 'revenue' | 'profit' | 'expenses';

const METRIC_LABEL: Record<Metric, string> = {
  revenue: 'Revenue',
  profit: 'Profit',
  expenses: 'Expenses',
};

const METRIC_COLOR: Record<Metric, string> = {
  revenue: '#2563eb',
  profit: '#16a34a',
  expenses: '#dc2626',
};

export function SalesTrendChart({
  data,
  currencySymbol,
}: {
  data: DayTrendPoint[];
  currencySymbol: string;
}) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const [metric, setMetric] = useState<Metric>('revenue');

  const barData = data.map((point) => ({
    value: Math.max(0, point[metric]),
    label: point.label,
    frontColor: METRIC_COLOR[metric],
  }));

  const max = Math.max(...barData.map((b) => b.value), 1);

  return (
    <Card className="overflow-hidden">
      <View className="flex-row items-center justify-between mb-3">
        <Text className="text-lg font-semibold text-neutral-900 dark:text-neutral-50">7-Day Trend</Text>
        <View className="flex-row rounded-full bg-neutral-100 dark:bg-neutral-800 p-1">
          {(['revenue', 'profit', 'expenses'] as Metric[]).map((m) => (
            <Pressable
              key={m}
              onPress={() => setMetric(m)}
              className={cn('rounded-full px-3 py-1', metric === m && 'bg-white dark:bg-surface-dark')}
            >
              <Text className={cn('text-xs', metric === m ? 'font-semibold text-primary dark:text-blue-400' : 'text-neutral-600 dark:text-neutral-300')}>
                {METRIC_LABEL[m]}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
      <View className="overflow-hidden">
        <BarChart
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
            <View className="bg-neutral-900 rounded-md px-2 py-1 -mt-8">
              <Text className="text-white text-xs">{formatMoneyCompact(item.value, currencySymbol)}</Text>
            </View>
          )}
        />
      </View>
    </Card>
  );
}
