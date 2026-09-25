import * as React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { ChevronLeft, type LucideIcon } from 'lucide-react-native';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/lib/i18n';

export interface PageHeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  onBack?: () => void;
  actionIcon?: LucideIcon;
  onAction?: () => void;
  actionLabel?: string;
  actionVariant?: 'default' | 'outline' | 'secondary';
  align?: 'left' | 'center';
  rightElement?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}

export function PageHeader({
  title,
  subtitle,
  showBack = false,
  onBack,
  actionIcon: ActionIcon,
  onAction,
  actionLabel,
  actionVariant = 'default',
  align = 'left',
  rightElement,
  children,
  className,
}: PageHeaderProps) {
  const { t } = useTranslation();
  const handleBack = () => {
    if (onBack) {
      onBack();
    } else if (router.canGoBack()) {
      router.back();
    }
  };

  const isCenter = align === 'center';

  return (
    <View className={cn('px-4 pt-1.5 pb-2.5 bg-background', className)}>
      <View className="flex-row items-center justify-between gap-3">
        {showBack ? (
          <Button
            variant="outline"
            size="icon"
            accessibilityRole="button"
            accessibilityLabel={t('common.back')}
            onPress={handleBack}
            className="h-10 w-10 rounded-2xl"
          >
            <Icon as={ChevronLeft} size={20} />
          </Button>
        ) : isCenter ? (
          <View className="w-10" />
        ) : null}

        <View className={cn('min-w-0 flex-1 px-1', isCenter && 'items-center text-center')}>
          <Text
            className={cn( 'text-xl font-bold tracking-tight text-foreground', isCenter && 'text-center' )}
            numberOfLines={1}
          >
            {title}
          </Text>
          {subtitle && (
            <Text
              className={cn( 'text-xs text-muted-foreground mt-0.5', isCenter && 'text-center' )}
              numberOfLines={1}
            >
              {subtitle}
            </Text>
          )}
        </View>

        {rightElement ? (
          <View className="items-end">{rightElement}</View>
        ) : ActionIcon && onAction ? (
          <Button
            variant={actionVariant}
            size="icon"
            accessibilityRole="button"
            accessibilityLabel={actionLabel || t('common.action')}
            onPress={onAction}
            className="h-10 w-10 rounded-2xl"
          >
            <Icon as={ActionIcon} size={18} className={actionVariant === 'outline' ? 'text-foreground' : 'text-white'} />
          </Button>
        ) : isCenter && showBack ? (
          <View className="w-10" />
        ) : null}
      </View>
      {children && <View className="mt-2">{children}</View>}
    </View>
  );
}
