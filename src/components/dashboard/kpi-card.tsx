import * as React from 'react';
import { View } from 'react-native';
import { TrendingUp, DollarSign, AlertTriangle, ArrowUpRight } from 'lucide-react-native';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { Icon } from '@/components/ui/icon';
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
    default: 'text-foreground',
    success: 'text-primary',
    warning: 'text-warning',
    danger: 'text-destructive',
  }[tone];

  const badgeBg = {
    default: 'bg-primary/10 text-primary',
    success: 'bg-primary/10 text-primary',
    warning: 'bg-warning/10 text-warning',
    danger: 'bg-destructive/10 text-destructive',
  }[tone];

  const IconComponent = {
    sales: TrendingUp,
    expenses: DollarSign,
    profit: ArrowUpRight,
    alert: AlertTriangle,
  }[icon ?? 'sales'];

  return (
    <Card className="flex-1 p-4 border border-border bg-card shadow-sm">
      <View className="flex-row items-center justify-between mb-2">
        <Text className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</Text>
        <View className={cn('h-8 w-8 items-center justify-center rounded-xl', badgeBg)}>
          <Icon as={IconComponent} size={16} />
        </View>
      </View>
      <Text className={cn('text-2xl font-bold tracking-tight', toneClass)}>{value}</Text>
      {sublabel && (
        <View className="flex-row items-center gap-1 mt-1.5">
          <Text className="text-xs text-muted-foreground font-medium">{sublabel}</Text>
        </View>
      )}
    </Card>
  );
}
