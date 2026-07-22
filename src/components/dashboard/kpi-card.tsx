import * as React from 'react';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

export function KpiCard({
  label,
  value,
  sublabel,
  tone = 'default',
}: {
  label: string;
  value: string;
  sublabel?: string;
  tone?: 'default' | 'success' | 'warning' | 'danger';
}) {
  const toneClass = {
    default: 'text-neutral-900 dark:text-neutral-50',
    success: 'text-success',
    warning: 'text-warning',
    danger: 'text-danger',
  }[tone];

  return (
    <Card className="flex-1">
      <Text className="text-sm text-neutral-500 mb-1">{label}</Text>
      <Text className={cn('text-2xl font-bold', toneClass)}>{value}</Text>
      {sublabel && <Text className="text-xs text-neutral-500 mt-1">{sublabel}</Text>}
    </Card>
  );
}
