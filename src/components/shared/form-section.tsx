import * as React from 'react';
import { View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils';

export interface FormSectionProps {
  title?: string;
  icon?: LucideIcon;
  children: React.ReactNode;
  className?: string;
}

export function FormSection({ title, icon: IconComponent, children, className }: FormSectionProps) {
  return (
    <Card className={cn('p-4 rounded-3xl border border-border bg-card shadow-sm mb-4', className)}>
      {title && (
        <View className="flex-row items-center gap-2 mb-3 pb-2 border-b border-border">
          {IconComponent && <Icon as={IconComponent} className="size-4.5 text-primary" />}
          <Text className="text-sm font-bold text-foreground">{title}</Text>
        </View>
      )}
      <View className="gap-3">{children}</View>
    </Card>
  );
}

export function DetailField({ label, value, subtext }: { label: string; value: string; subtext?: string }) {
  return (
    <View className="flex-row items-center justify-between py-1.5 border-b border-border/50">
      <Text className="text-xs font-medium text-muted-foreground">{label}</Text>
      <View className="items-end">
        <Text className="text-sm font-bold text-foreground">{value}</Text>
        {subtext && <Text className="text-[10px] text-muted-foreground">{subtext}</Text>}
      </View>
    </View>
  );
}
