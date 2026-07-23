import { TextClassContext } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';
import { ActivityIndicator, Platform, Pressable, View } from 'react-native';

const buttonVariants = cva(
  cn(
    'group shrink-0 flex-row items-center justify-center gap-2 rounded-md shadow-none',
    Platform.select({
      web: "focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive whitespace-nowrap outline-none transition-all focus-visible:ring-[3px] disabled:pointer-events-none [&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0",
    })
  ),
  {
    variants: {
      variant: {
        default: cn(
          'bg-primary active:bg-primary/90 shadow-sm shadow-black/5 rounded-btn h-11',
          Platform.select({ web: 'hover:bg-primary/90' })
        ),
        destructive: cn(
          'bg-danger active:bg-danger/90 shadow-sm shadow-black/5 rounded-btn h-11',
          Platform.select({
            web: 'hover:bg-danger/90',
          })
        ),
        outline: cn(
          'border border-border dark:border-border-dark bg-white dark:bg-surface-dark active:bg-neutral-100 dark:active:bg-neutral-800 shadow-sm shadow-black/5 rounded-btn h-11',
          Platform.select({
            web: 'hover:bg-neutral-100 dark:hover:bg-neutral-800',
          })
        ),
        secondary: cn(
          'bg-neutral-100 dark:bg-neutral-800 active:bg-neutral-200 dark:active:bg-neutral-700 shadow-sm shadow-black/5 rounded-btn h-11',
          Platform.select({ web: 'hover:bg-neutral-200' })
        ),
        ghost: cn(
          'active:bg-neutral-100 dark:active:bg-neutral-800 rounded-btn h-11',
          Platform.select({ web: 'hover:bg-neutral-100 dark:hover:bg-neutral-800' })
        ),
        link: '',
      },
      size: {
        default: cn('h-10 px-4 py-2 sm:h-9', Platform.select({ web: 'has-[>svg]:px-3' })),
        sm: cn('h-9 gap-1.5 rounded-md px-3 sm:h-8', Platform.select({ web: 'has-[>svg]:px-2.5' })),
        lg: cn('h-11 rounded-md px-6 sm:h-10', Platform.select({ web: 'has-[>svg]:px-4' })),
        icon: 'h-10 w-10 sm:h-9 sm:w-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

const buttonTextVariants = cva(
  cn(
    'text-neutral-900 dark:text-neutral-50 text-sm font-semibold',
    Platform.select({ web: 'pointer-events-none transition-colors' })
  ),
  {
    variants: {
      variant: {
        default: 'text-white font-semibold',
        destructive: 'text-white font-semibold',
        outline: 'text-neutral-900 dark:text-neutral-50 font-semibold',
        secondary: 'text-neutral-900 dark:text-neutral-50 font-semibold',
        ghost: 'text-neutral-900 dark:text-neutral-50 font-semibold',
        link: cn(
          'text-primary dark:text-blue-400 group-active:underline',
          Platform.select({ web: 'underline-offset-4 hover:underline group-hover:underline' })
        ),
      },
      size: {
        default: '',
        sm: '',
        lg: '',
        icon: '',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

type ButtonProps = React.ComponentProps<typeof Pressable> &
  React.RefAttributes<typeof Pressable> &
  VariantProps<typeof buttonVariants> & {
    loading?: boolean;
  };

function Button({ className, variant, size, loading, ...props }: ButtonProps) {
  return (
    <TextClassContext.Provider value={buttonTextVariants({ variant, size })}>
      <Pressable
        className={cn((props.disabled || loading) && 'opacity-50', buttonVariants({ variant, size }), className)}
        role="button"
        disabled={props.disabled || loading}
        {...props}
      >
        {loading ? (
          <View className="flex-row items-center justify-center gap-2">
            <ActivityIndicator
              size="small"
              color={variant === 'outline' || variant === 'ghost' || variant === 'secondary' ? '#0f172a' : '#ffffff'}
            />
          </View>
        ) : (
          props.children
        )}
      </Pressable>
    </TextClassContext.Provider>
  );
}

export { Button, buttonTextVariants, buttonVariants };
export type { ButtonProps };