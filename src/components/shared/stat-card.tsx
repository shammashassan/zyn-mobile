import * as React from 'react';
import { View, Pressable } from 'react-native';
import { Activity, AlertTriangle, CheckCircle, Receipt, TrendingUp, type LucideIcon } from 'lucide-react-native';
import { Text } from '@/components/ui/text';
import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils';

export interface StatCardProps {
  label: string;
  value: string;
  icon?: LucideIcon;
  tone?: 'primary' | 'success' | 'warning' | 'danger' | 'neutral';
  subtext?: string;
  onPress?: () => void;
  className?: string;
}

const DEFAULT_ICONS = {
  primary: TrendingUp,
  success: CheckCircle,
  warning: AlertTriangle,
  danger: Receipt,
  neutral: Activity,
};

const TONE_CONFIG = {
  primary: {
    card: 'border-primary/25 bg-primary/10',
    badge: 'bg-primary/20',
    icon: 'text-primary',
    subtext: 'text-primary/80 font-medium',
  },
  success: {
    card: 'border-primary/25 bg-primary/10',
    badge: 'bg-primary/20',
    icon: 'text-primary',
    subtext: 'text-primary/80 font-medium',
  },
  warning: {
    card: 'border-warning/25 bg-warning/10',
    badge: 'bg-warning/20',
    icon: 'text-warning',
    subtext: 'text-warning/80 font-medium',
  },
  danger: {
    card: 'border-destructive/25 bg-destructive/10',
    badge: 'bg-destructive/20',
    icon: 'text-destructive',
    subtext: 'text-destructive/80 font-medium',
  },
  neutral: {
    card: 'border-border bg-card shadow-sm',
    badge: 'bg-muted',
    icon: 'text-muted-foreground',
    subtext: 'text-muted-foreground font-medium',
  },
};

export function StatCard({
  label,
  value,
  icon,
  tone = 'primary',
  subtext,
  onPress,
  className,
}: StatCardProps) {
  const IconComponent = icon || DEFAULT_ICONS[tone] || DEFAULT_ICONS.primary;
  const config = TONE_CONFIG[tone] || TONE_CONFIG.primary;

  const cardElement = (
    <View
      className={cn( 'min-h-[84px] w-full justify-between gap-2 rounded-[22px] p-3.5 border', config.card, className )}
    >
      <View className="flex-row items-center justify-between gap-2">
        <Text
          className="min-w-0 flex-1 text-[10px] leading-3 font-bold uppercase tracking-wider text-muted-foreground"
          numberOfLines={1}
        >
          {label}
        </Text>
        <View className={cn('h-7 w-7 items-center justify-center rounded-xl', config.badge)}>
          <Icon as={IconComponent} size={14} className={config.icon} />
        </View>
      </View>

      <View className="mt-1">
        <Text
          className="text-[19px] leading-6 font-bold tracking-tight text-foreground"
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {value}
        </Text>
        {subtext && (
          <Text className={cn('text-[11px] leading-4 mt-0.5', config.subtext)} numberOfLines={1}>
            {subtext}
          </Text>
        )}
      </View>
    </View>
  );

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        className="flex-1 min-w-[130px] active:scale-[0.98] active:opacity-90"
      >
        {cardElement}
      </Pressable>
    );
  }

  return <View className="flex-1 min-w-[130px]">{cardElement}</View>;
}

export function StatGroup({ children, className }: { children: React.ReactNode; className?: string }) {
  return <View className={cn('flex-row flex-wrap gap-3 px-4 py-2', className)}>{children}</View>;
}
