import * as React from 'react';
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { FadeInDown, FadeOutUp } from 'react-native-reanimated';
import { CheckCircle2, XCircle, Info } from 'lucide-react-native';
import { Text } from '@/components/ui/text';
import { Icon } from '@/components/ui/icon';
import { useUiStore } from '@/stores/uiStore';

const ICONS = {
  success: CheckCircle2,
  error: XCircle,
  info: Info,
};

const ICON_CLASS = {
  success: 'text-primary',
  error: 'text-destructive',
  info: 'text-primary',
};

export function ToastHost() {
  const toast = useUiStore((s) => s.toast);
  const clearToast = useUiStore((s) => s.clearToast);

  useEffect(() => {
    if (!toast) return;
    const timeout = setTimeout(clearToast, 2500);
    return () => clearTimeout(timeout);
  }, [toast, clearToast]);

  if (!toast) return null;
  const ToastIcon = ICONS[toast.variant];

  return (
    <View pointerEvents="none" className="absolute top-14 left-0 right-0 items-center z-50">
      <Animated.View
        entering={FadeInDown.duration(200)}
        exiting={FadeOutUp.duration(200)}
        className="flex-row items-center gap-2 rounded-full bg-popover border border-border px-4 py-2.5 shadow-lg"
      >
        <Icon as={ToastIcon} size={16} className={ICON_CLASS[toast.variant]} />
        <Text className="text-popover-foreground text-sm font-medium">{toast.message}</Text>
      </Animated.View>
    </View>
  );
}
