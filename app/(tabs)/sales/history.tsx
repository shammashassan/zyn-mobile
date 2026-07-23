import * as React from 'react';
import { useState, useCallback } from 'react';
import { View, FlatList, Pressable, RefreshControl } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useColorScheme } from 'nativewind';
import { ChevronLeft, Receipt } from 'lucide-react-native';
import { useQueryClient } from '@tanstack/react-query';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useSales } from '@/hooks/useSales';
import { useSettings } from '@/hooks/useSettings';
import { formatMoney } from '@/lib/currency';
import { format } from 'date-fns';

export default function SalesHistory() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { data: sales, isLoading } = useSales();
  const { data: settings } = useSettings();
  const symbol = settings?.currency_symbol ?? '₹';
  const queryClient = useQueryClient();

  useFocusEffect(
    useCallback(() => {
      queryClient.invalidateQueries({ queryKey: ['sales'] });
    }, [queryClient])
  );

  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await queryClient.invalidateQueries({ queryKey: ['sales'] });
    setRefreshing(false);
  }, [queryClient]);

  return (
    <Screen>
      <View className="flex-row items-center px-4 pt-2 pb-2">
        <Pressable
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace('/(tabs)/sales');
            }
          }}
          className="p-2 -ml-2"
        >
          <ChevronLeft size={22} color={isDark ? '#f8fafc' : '#0f172a'} />
        </Pressable>
        <Text className="text-lg font-semibold ml-1 text-neutral-900 dark:text-neutral-50">Sales History</Text>
      </View>

      <FlatList
        data={sales ?? []}
        keyExtractor={(item) => item.id}
        contentContainerClassName="px-4 pb-8"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          !isLoading ? (
            <View className="items-center py-16">
              <Receipt size={32} color="#94a3b8" />
              <Text className="text-neutral-500 dark:text-neutral-400 mt-3">No sales recorded yet</Text>
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <Pressable onPress={() => router.push(`/(tabs)/sales/${item.id}`)} className="mb-3">
            <Card>
              <View className="flex-row items-center justify-between">
                <View className="flex-1">
                  <Text className="font-semibold text-neutral-900 dark:text-neutral-50">{item.saleNumber}</Text>
                  <Text className="text-neutral-500 dark:text-neutral-400 text-xs mt-0.5">
                    {item.customerName} · {format(item.createdAt, 'dd MMM, h:mm a')}
                  </Text>
                </View>
                <View className="items-end">
                  <Text className="font-bold text-base text-neutral-900 dark:text-neutral-50">{formatMoney(item.total, symbol)}</Text>
                  <Badge
                    variant={item.status === 'completed' ? 'success' : item.status === 'credit' ? 'warning' : 'danger'}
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
