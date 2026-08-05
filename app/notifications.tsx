import * as React from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Bell, ChevronRight, Package, AlertTriangle } from 'lucide-react-native';

import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Icon } from '@/components/ui/icon';
import { PageHeader } from '@/components/shared/page-header';
import { useTranslation } from '@/lib/i18n';
import { useLowStockProducts } from '@/hooks/useProducts';
import { Badge } from '@/components/ui/badge';

export default function NotificationsScreen() {
  const { t } = useTranslation();
  const { data: lowStock, isLoading } = useLowStockProducts();

  const notifications = React.useMemo(() => {
    if (!lowStock) return [];
    return lowStock.map(product => ({
      id: product.id,
      title: product.name,
      message: product.stockQuantity === 0 
        ? t('dashboard.outOfStock')
        : `${product.stockQuantity} ${product.unit} remaining`,
      isOutOfStock: product.stockQuantity === 0,
      productId: product.id
    }));
  }, [lowStock, t]);

  return (
    <Screen>
      <PageHeader
        title={t('dashboard.systemNotifications')}
        subtitle={t('dashboard.whatNeedsYouNow')}
        showBack
        onBack={() => router.back()}
      />
      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id}
        contentContainerClassName="px-4 pt-2 pb-28"
        ListEmptyComponent={
          !isLoading ? (
            <View className="items-center px-6 py-12">
              <View className="h-12 w-12 items-center justify-center rounded-2xl bg-primary-light ">
                <Icon as={Bell} size={22} className="text-primary" />
              </View>
              <Text className="mt-3 font-bold text-foreground">
                {t('dashboard.noPendingAlerts')}
              </Text>
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push(`/(tabs)/products/${item.productId}`)}
            className="mb-3 rounded-3xl border border-border bg-card p-4 active:scale-[0.99] shadow-sm"
          >
            <View className="flex-row items-center">
              <View
                className={
                  item.isOutOfStock
                    ? 'h-11 w-11 items-center justify-center rounded-2xl bg-destructive/10'
                    : 'h-11 w-11 items-center justify-center rounded-2xl bg-warning/10'
                }
              >
                <Icon
                  as={item.isOutOfStock ? AlertTriangle : Package}
                  size={19}
                  className={item.isOutOfStock ? 'text-destructive' : 'text-warning'}
                />
              </View>
              <View className="ml-3 flex-1 pr-1">
                <View className="flex-row justify-between items-start mb-1 gap-2">
                  <Text className="font-bold text-base text-foreground flex-1">
                    {item.title}
                  </Text>
                </View>
                <View className="flex-row justify-between items-center gap-2">
                  <Text className="text-xs text-muted-foreground flex-1">
                    {item.message}
                  </Text>
                  <Badge
                    variant={item.isOutOfStock ? 'danger' : 'warning'}
                    className="shrink-0"
                  >
                    <Text className="text-[10px] font-bold capitalize">
                      {item.isOutOfStock ? t('dashboard.outOfStock') : t('dashboard.lowStock')}
                    </Text>
                  </Badge>
                </View>
              </View>
              <Icon as={ChevronRight} size={18} className="ml-2 text-muted-foreground" />
            </View>
          </Pressable>
        )}
      />
    </Screen>
  );
}
