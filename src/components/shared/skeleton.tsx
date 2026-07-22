import * as React from 'react';
import { View, type ViewProps } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { cn } from '@/lib/utils';
import { useEffect } from 'react';

export function Skeleton({ className, ...props }: ViewProps & { className?: string }) {
  const opacity = useSharedValue(0.4);

  useEffect(() => {
    opacity.value = withRepeat(withTiming(1, { duration: 700 }), -1, true);
  }, [opacity]);

  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      style={style}
      className={cn('rounded-lg bg-neutral-200 dark:bg-neutral-700', className)}
      {...props}
    />
  );
}

export function CardSkeleton() {
  return (
    <View className="rounded-card border border-border bg-white p-4 dark:border-border-dark dark:bg-surface-dark">
      <Skeleton className="h-4 w-24 mb-3" />
      <Skeleton className="h-7 w-32" />
    </View>
  );
}
