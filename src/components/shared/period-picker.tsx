import * as React from 'react';
import { useState } from 'react';
import { View, Pressable } from 'react-native';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

export type PeriodKey = 'today' | 'week' | 'month' | 'quarter' | 'year';

const PERIODS: { key: PeriodKey; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: 'week', label: 'This Week' },
  { key: 'month', label: 'This Month' },
  { key: 'quarter', label: 'This Quarter' },
  { key: 'year', label: 'This Year' },
];

export function getPeriodRange(period: PeriodKey): { from: number; to: number } {
  const now = new Date();
  const to = now.getTime();
  const from = new Date(now);

  if (period === 'today') {
    from.setHours(0, 0, 0, 0);
  } else if (period === 'week') {
    const day = from.getDay();
    from.setDate(from.getDate() - day);
    from.setHours(0, 0, 0, 0);
  } else if (period === 'month') {
    from.setDate(1);
    from.setHours(0, 0, 0, 0);
  } else if (period === 'quarter') {
    const quarterStartMonth = Math.floor(from.getMonth() / 3) * 3;
    from.setMonth(quarterStartMonth, 1);
    from.setHours(0, 0, 0, 0);
  } else {
    from.setMonth(0, 1);
    from.setHours(0, 0, 0, 0);
  }

  return { from: from.getTime(), to };
}

export function usePeriodPicker(initial: PeriodKey = 'month') {
  const [period, setPeriod] = useState<PeriodKey>(initial);
  const range = getPeriodRange(period);
  return { period, setPeriod, ...range };
}

export function PeriodPicker({ period, onChange }: { period: PeriodKey; onChange: (p: PeriodKey) => void }) {
  return (
    <View className="flex-row flex-wrap gap-2">
      {PERIODS.map((p) => (
        <Pressable
          key={p.key}
          onPress={() => onChange(p.key)}
          className={cn(
            'rounded-full border px-3 py-1.5',
            period === p.key ? 'border-primary bg-primary-light' : 'border-border dark:border-border-dark',
          )}
        >
          <Text className={cn('text-sm', period === p.key && 'text-primary font-semibold')}>{p.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}
