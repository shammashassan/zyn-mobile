import * as React from 'react';
import { View } from 'react-native';
import { cn } from '@/lib/utils';

export function OnboardingProgress({ step }: { step: 1 | 2 | 3 }) {
  return (
    <View className="flex-row gap-2 px-6 pt-4">
      {[1, 2, 3].map((i) => (
        <View
          key={i}
          className={cn(
            'h-1.5 flex-1 rounded-full',
            i <= step ? 'bg-primary' : 'bg-neutral-200 dark:bg-neutral-700',
          )}
        />
      ))}
    </View>
  );
}
