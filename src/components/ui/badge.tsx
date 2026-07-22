import * as React from 'react';
import { View } from 'react-native';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';
import { Text, TextClassContext } from './text';

const badgeVariants = cva('self-start rounded-full px-2.5 py-1', {
  variants: {
    variant: {
      default: 'bg-neutral-100 dark:bg-neutral-700',
      success: 'bg-success/15',
      warning: 'bg-warning/15',
      danger: 'bg-danger/15',
      primary: 'bg-primary-light',
    },
  },
  defaultVariants: { variant: 'default' },
});

const badgeTextVariants = cva('text-xs font-medium', {
  variants: {
    variant: {
      default: 'text-neutral-700 dark:text-neutral-200',
      success: 'text-success',
      warning: 'text-warning',
      danger: 'text-danger',
      primary: 'text-primary',
    },
  },
  defaultVariants: { variant: 'default' },
});

export interface BadgeProps extends VariantProps<typeof badgeVariants> {
  children: React.ReactNode;
  className?: string;
}

export function Badge({ variant, children, className }: BadgeProps) {
  return (
    <View className={cn(badgeVariants({ variant }), className)}>
      <TextClassContext.Provider value={badgeTextVariants({ variant })}>
        <Text>{children}</Text>
      </TextClassContext.Provider>
    </View>
  );
}
