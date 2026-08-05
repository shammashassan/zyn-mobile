import { TextClassContext } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import { cva, type VariantProps } from 'class-variance-authority';
import { useColorScheme } from 'nativewind';
import * as React from 'react';
import { ActivityIndicator, Platform, Pressable, View } from 'react-native';

const buttonVariants = cva(
  cn(
    'group shrink-0 flex-row items-center justify-center gap-2 rounded-2xl shadow-none active:scale-[0.98]',
    Platform.select({
      web: "focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive whitespace-nowrap outline-none transition-all focus-visible:ring-[3px] disabled:pointer-events-none [&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0",
    })
  ),
  {
    variants: {
      variant: {
        default: cn(
          'bg-primary active:bg-primary/90 shadow-sm shadow-black/5 rounded-btn',
          Platform.select({ web: 'hover:bg-primary/90' })
        ),
        destructive: cn(
          'bg-destructive active:bg-destructive/90 shadow-sm shadow-black/5 rounded-btn',
          Platform.select({
            web: 'hover:bg-destructive/90',
          })
        ),
        outline: cn(
          'border border-border bg-card active:bg-muted shadow-sm shadow-black/5 rounded-btn',
          Platform.select({
            web: 'hover:bg-muted',
          })
        ),
        secondary: cn(
          'bg-muted active:bg-muted/80 shadow-sm shadow-black/5 rounded-btn',
          Platform.select({ web: 'hover:bg-muted' })
        ),
        ghost: cn(
          'active:bg-muted rounded-btn',
          Platform.select({ web: 'hover:bg-muted' })
        ),
        link: '',
      },
      size: {
        default: cn('min-h-[44px] px-4 py-2 sm:min-h-[40px]', Platform.select({ web: 'has-[>svg]:px-3' })),
        sm: cn('min-h-[36px] gap-1.5 rounded-xl px-3 py-1 sm:min-h-[32px]', Platform.select({ web: 'has-[>svg]:px-2.5' })),
        lg: cn('min-h-[48px] rounded-2xl px-6 py-3 sm:min-h-[44px]', Platform.select({ web: 'has-[>svg]:px-4' })),
        icon: 'h-10 w-10 sm:h-9 sm:w-9 rounded-2xl',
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
    'text-foreground text-sm font-semibold text-center shrink',
    Platform.select({ web: 'pointer-events-none transition-colors' })
  ),
  {
    variants: {
      variant: {
        default: 'text-primary-foreground font-semibold',
        destructive: 'text-destructive-foreground font-semibold',
        outline: 'text-foreground font-semibold',
        secondary: 'text-foreground font-semibold',
        ghost: 'text-foreground font-semibold',
        link: cn(
          'text-primary group-active:underline',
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
  const loaderClassName =
    variant === 'outline' || variant === 'ghost' || variant === 'secondary'
      ? 'text-foreground'
      : 'text-primary-foreground';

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
              className={loaderClassName}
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
