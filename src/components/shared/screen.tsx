import * as React from 'react';
import { View, type ViewProps, ScrollView, type ScrollViewProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { cn } from '@/lib/utils';

export function Screen({ className, ...props }: ViewProps & { className?: string }) {
  return (
    <SafeAreaView
      className={cn('flex-1 bg-background dark:bg-background-dark', className)}
      edges={['top', 'left', 'right']}
    >
      <View className="flex-1" {...props} />
    </SafeAreaView>
  );
}

export function ScrollScreen({
  className,
  contentContainerClassName,
  ...props
}: ScrollViewProps & { className?: string; contentContainerClassName?: string }) {
  return (
    <SafeAreaView
      className={cn('flex-1 bg-background dark:bg-background-dark', className)}
      edges={['top', 'left', 'right']}
    >
      <ScrollView
        className="flex-1"
        contentContainerClassName={cn('px-4 pb-8', contentContainerClassName)}
        {...props}
      />
    </SafeAreaView>
  );
}
