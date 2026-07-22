import * as React from 'react';
import { Pressable, type PressableProps, ActivityIndicator } from 'react-native';
import * as Haptics from 'expo-haptics';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';
import { TextClassContext } from './text';

const buttonVariants = cva(
  'flex-row items-center justify-center rounded-btn active:opacity-80 disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'bg-primary',
        secondary: 'bg-primary-light',
        outline: 'border border-border dark:border-border-dark bg-transparent',
        ghost: 'bg-transparent',
        destructive: 'bg-danger',
      },
      size: {
        default: 'h-12 px-5',
        sm: 'h-9 px-3',
        lg: 'h-14 px-6',
        icon: 'h-11 w-11',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

const buttonTextVariants = cva('font-semibold text-base', {
  variants: {
    variant: {
      default: 'text-white',
      secondary: 'text-primary',
      outline: 'text-neutral-900 dark:text-neutral-50',
      ghost: 'text-neutral-900 dark:text-neutral-50',
      destructive: 'text-white',
    },
  },
  defaultVariants: { variant: 'default' },
});

export interface ButtonProps
  extends Omit<PressableProps, 'children'>,
    VariantProps<typeof buttonVariants> {
  className?: string;
  loading?: boolean;
  haptic?: boolean;
  children?: React.ReactNode;
}

export function Button({
  className,
  variant,
  size,
  loading,
  haptic = true,
  disabled,
  onPress,
  children,
  ...props
}: ButtonProps) {
  return (
    <Pressable
      className={cn(buttonVariants({ variant, size }), className)}
      disabled={disabled || loading}
      onPress={(e) => {
        if (haptic) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress?.(e);
      }}
      {...props}
    >
      <TextClassContext.Provider value={buttonTextVariants({ variant })}>
        {loading ? <ActivityIndicator color="#fff" /> : children}
      </TextClassContext.Provider>
    </Pressable>
  );
}
