import * as React from 'react';
import { Text as RNText, type TextProps } from 'react-native';
import { createContext, useContext } from 'react';
import { cn } from '@/lib/utils';

export const TextClassContext = createContext<string | undefined>(undefined);

export function Text({ className, ...props }: TextProps & { className?: string }) {
  const inherited = useContext(TextClassContext);
  return (
    <RNText
      className={cn('text-base text-neutral-900 dark:text-neutral-50', inherited, className)}
      {...props}
    />
  );
}
