import * as React from 'react';
import { View, FlatList, Pressable } from 'react-native';
import { router } from 'expo-router';
import { useColorScheme } from 'nativewind';
import { Plus, ShoppingCart, ChevronLeft } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { usePurchases } from '@/hooks/usePurchases';
import { useSettings } from '@/hooks/useSettings';
import { formatMoney } from '@/lib/currency';
import { format } from 'date-fns';

export default function PurchasesIndex() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { data: purchases, isLoading } = usePurchases();
  const { data: settings } = useSettings();
  const symbol = settings?.currency_symbol ?? '₹';

  return (
    <Screen>
      <View className="flex-row items-center justify-between px-4 pt-2 pb-2">
        <View className="flex-row items-center">
          <Pressable onPress={() => router.back()} className="p-2 -ml-2">
            <ChevronLeft size={22} color={isDark ? '#f8fafc' : '#0f172a'} />
          </Pressable>
          <Text className="text-lg font-semibold ml-1 text-neutral-900 dark:text-neutral-50">Purchases</Text>
        </View>
        <Pressable
          onPress={() => router.push('/more/purchases/new')}
          className="h-10 w-10 items-center justify-center rounded-full bg-primary"
        >
          <Plus size={20} color="#fff" />
        </Pressable>
      </View>

      <FlatList
        data={purchases ?? []}
        keyExtractor={(p) => p.id}
        contentContainerClassName="px-4 pb-8"
        ListEmptyComponent={
          !isLoading ? (
            <View className="items-center py-16">
              <ShoppingCart size={32} color="#94a3b8" />
              <Text className="text-neutral-500 dark:text-neutral-400 mt-3">No purchases recorded yet</Text>
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <Pressable onPress={() => router.push(`/more/purchases/${item.id}`)} className="mb-3">
            <Card>
              <View className="flex-row items-center justify-between">
                <View className="flex-1">
                  <Text className="font-semibold text-neutral-900 dark:text-neutral-50">{item.purchaseNumber}</Text>
                  <Text className="text-neutral-500 dark:text-neutral-400 text-xs mt-0.5">
                    {item.supplierName} · {format(item.createdAt, 'dd MMM, h:mm a')}
                  </Text>
                </View>
                <View className="items-end">
                  <Text className="font-bold text-base text-neutral-900 dark:text-neutral-50">{formatMoney(item.total, symbol)}</Text>
                  <Badge
                    variant={item.status === 'received' ? 'success' : item.status === 'partial' ? 'warning' : 'danger'}
                    className="mt-1"
                  >
                    <Text className="capitalize text-xs font-semibold">{item.status}</Text>
                  </Badge>
                </View>
              </View>
            </Card>
          </Pressable>
        )}
      />
    </Screen>
  );
}
