import * as React from 'react';
import { useState } from 'react';
import { View, Pressable } from 'react-native';
import { BarChart } from 'react-native-gifted-charts';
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
  const [metric, setMetric] = useState<Metric>('revenue');

  const barData = data.map((point) => ({
    value: Math.max(0, point[metric]),
    label: point.label,
    frontColor: METRIC_COLOR[metric],
  }));

  const max = Math.max(...barData.map((b) => b.value), 1);

  return (
    <Card>
      <View className="flex-row items-center justify-between mb-3">
        <Text className="text-lg font-semibold">7-Day Trend</Text>
        <View className="flex-row rounded-full bg-neutral-100 dark:bg-neutral-700 p-1">
          {(['revenue', 'profit', 'expenses'] as Metric[]).map((m) => (
            <Pressable
              key={m}
              onPress={() => setMetric(m)}
              className={cn('rounded-full px-3 py-1', metric === m && 'bg-white dark:bg-surface-dark')}
            >
              <Text className={cn('text-xs', metric === m && 'font-semibold text-primary')}>
                {METRIC_LABEL[m]}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
      <BarChart
        data={barData}
        height={160}
        barWidth={22}
        spacing={18}
        roundedTop
        maxValue={max * 1.2}
        noOfSections={3}
        yAxisTextStyle={{ color: '#94a3b8', fontSize: 10 }}
        xAxisLabelTextStyle={{ color: '#94a3b8', fontSize: 10 }}
        renderTooltip={(item: { value: number }) => (
          <View className="bg-neutral-900 rounded-md px-2 py-1 -mt-8">
            <Text className="text-white text-xs">{formatMoneyCompact(item.value, currencySymbol)}</Text>
          </View>
        )}
      />
    </Card>
  );
}
