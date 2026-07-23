import * as React from 'react';
import { View } from 'react-native';
import { TrendingUp, DollarSign, AlertTriangle, ArrowUpRight } from 'lucide-react-native';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

export function KpiCard({
  label,
  value,
  sublabel,
  tone = 'default',
  icon,
}: {
  label: string;
  value: string;
  sublabel?: string;
  tone?: 'default' | 'success' | 'warning' | 'danger';
  icon?: 'sales' | 'expenses' | 'profit' | 'alert';
}) {
  const toneClass = {
    default: 'text-neutral-900 dark:text-neutral-50',
    success: 'text-emerald-600 dark:text-emerald-400',
    warning: 'text-amber-600 dark:text-amber-400',
    danger: 'text-rose-600 dark:text-rose-400',
  }[tone];

  const badgeBg = {
    default: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
    success: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    warning: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
    danger: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
  }[tone];

  const IconComponent = {
    sales: TrendingUp,
    expenses: DollarSign,
    profit: ArrowUpRight,
    alert: AlertTriangle,
  }[icon ?? 'sales'];

  return (
    <Card className="flex-1 p-4 border border-border dark:border-border-dark/80 bg-white dark:bg-surface-dark shadow-sm">
      <View className="flex-row items-center justify-between mb-2">
        <Text className="text-xs font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">{label}</Text>
        <View className={cn('h-8 w-8 items-center justify-center rounded-xl', badgeBg)}>
          <IconComponent size={16} />
        </View>
      </View>
      <Text className={cn('text-2xl font-bold tracking-tight', toneClass)}>{value}</Text>
      {sublabel && (
        <View className="flex-row items-center gap-1 mt-1.5">
          <Text className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">{sublabel}</Text>
        </View>
      )}
    </Card>
  );
}
