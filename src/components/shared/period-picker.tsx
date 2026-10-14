import * as React from 'react';
import { useState } from 'react';
import { View, Pressable, ScrollView } from 'react-native';
import { Calendar } from 'lucide-react-native';
import { Text } from '@/components/ui/text';
import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/lib/i18n';

export type PeriodKey = 'today' | 'week' | 'month' | 'quarter' | 'year';

const PERIOD_KEYS: PeriodKey[] = ['today', 'week', 'month', 'quarter', 'year'];

export function getPeriodRange(period: PeriodKey): { from: number; to: number } {
  const now = new Date();
  const to = new Date(now);
  to.setHours(23, 59, 59, 999);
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

  return { from: from.getTime(), to: to.getTime() };
}

export function usePeriodPicker(initial: PeriodKey = 'month') {
  const [period, setPeriod] = useState<PeriodKey>(initial);
  const range = React.useMemo(() => getPeriodRange(period), [period]);
  return { period, setPeriod, ...range };
}

export function PeriodPicker({ period, onChange }: { period: PeriodKey; onChange: (p: PeriodKey) => void }) {
  const { t } = useTranslation();

  const labels: Record<PeriodKey, string> = {
    today: t('periods.today'),
    week: t('periods.week'),
    month: t('periods.month'),
    quarter: t('periods.quarter'),
    year: t('periods.year'),
  };

  return (
    <View className="flex-row items-center gap-2">
      <View className="h-9 w-9 items-center justify-center rounded-xl bg-muted">
        <Icon as={Calendar} size={15} className="text-muted-foreground" />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-1">
        <View className="flex-row items-center gap-2">
          {PERIOD_KEYS.map((key) => {
            const selected = period === key;
            return (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => onChange(key)}
                className={cn( 'min-h-9 rounded-xl px-3.5 flex-row items-center justify-center active:scale-95', selected ? 'bg-primary' : 'border border-border bg-card' )}
              >
                <Text
                  className={cn( 'text-xs font-bold', selected ? 'text-primary-foreground' : 'text-muted-foreground' )}
                  numberOfLines={1}
                >
                  {labels[key]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}
