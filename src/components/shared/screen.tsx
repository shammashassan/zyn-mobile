import * as React from 'react';
import {
  View,
  type ViewProps,
  ScrollView,
  type ScrollViewProps,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { cn } from '@/lib/utils';

export function Screen({ className, ...props }: ViewProps & { className?: string }) {
  return (
    <SafeAreaView
      className={cn('flex-1 bg-background', className)}
      edges={['top', 'left', 'right']}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
      >
        <View className="flex-1" {...props} />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function ScrollScreen({
  className,
  contentContainerClassName,
  ...props
}: ScrollViewProps & {
  className?: string;
  contentContainerClassName?: string;
}) {
  return (
    <SafeAreaView
      className={cn('flex-1 bg-background', className)}
      edges={['top', 'left', 'right']}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
        <ScrollView
          className="flex-1"
          contentContainerClassName={cn('px-4 pb-28', contentContainerClassName)}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          {...props}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
