import * as React from 'react';
import { TextInput, type TextInputProps } from 'react-native';
import { cn } from '@/lib/utils';

export interface InputProps extends TextInputProps {
  className?: string;
}

export const Input = React.forwardRef<TextInput, InputProps>(({ className, ...props }, ref) => {
  return (
    <TextInput
      ref={ref}
      className={cn(
        'h-12 rounded-input border border-border bg-white px-4 text-base text-neutral-900',
        'dark:border-border-dark dark:bg-surface-dark dark:text-neutral-50',
        'placeholder:text-neutral-500',
        className,
      )}
      placeholderTextColor="#64748b"
      {...props}
    />
  );
});
Input.displayName = 'Input';
