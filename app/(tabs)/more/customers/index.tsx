import * as React from 'react';
import { useState } from 'react';
import { View, FlatList, Pressable } from 'react-native';
import { router } from 'expo-router';
import { useColorScheme } from 'nativewind';
import { Search, Plus, Users, ChevronLeft } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { CustomerBalanceBadge } from '@/components/shared/balance-badge';
import { useCustomers } from '@/hooks/useCustomers';
import { useSettings } from '@/hooks/useSettings';

export default function CustomersIndex() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const [search, setSearch] = useState('');
  const { data: customers, isLoading } = useCustomers({ search });
  const { data: settings } = useSettings();
  const symbol = settings?.currency_symbol ?? '₹';

  return (
    <Screen>
      <View className="flex-row items-center justify-between px-4 pt-2 pb-2">
        <View className="flex-row items-center">
          <Pressable onPress={() => router.back()} className="p-2 -ml-2">
            <ChevronLeft size={22} color={isDark ? '#f8fafc' : '#0f172a'} />
          </Pressable>
          <Text className="text-lg font-semibold ml-1 text-neutral-900 dark:text-neutral-50">Customers</Text>
        </View>
        <Pressable
          onPress={() => router.push('/more/customers/new')}
          className="h-10 w-10 items-center justify-center rounded-full bg-primary"
        >
          <Plus size={20} color="#fff" />
        </Pressable>
      </View>

      <View className="px-4 mb-3">
        <View className="flex-row items-center rounded-input border border-border dark:border-border-dark bg-white dark:bg-surface-dark px-3">
          <Search size={16} color={isDark ? '#94a3b8' : '#64748b'} />
          <Input
            placeholder="Search name, phone"
            value={search}
            onChangeText={setSearch}
            className="border-0 bg-transparent flex-1 h-11"
          />
        </View>
      </View>

      <FlatList
        data={customers ?? []}
        keyExtractor={(c) => c.id}
        contentContainerClassName="px-4 pb-8"
        ListEmptyComponent={
          !isLoading ? (
            <View className="items-center py-16">
              <Users size={32} color="#94a3b8" />
              <Text className="text-neutral-500 dark:text-neutral-400 mt-3">No customers yet</Text>
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <Pressable onPress={() => router.push(`/more/customers/${item.id}`)} className="mb-3">
            <Card className="flex-row items-center justify-between">
              <View className="flex-1">
                <Text className="font-semibold text-neutral-900 dark:text-neutral-50">{item.name}</Text>
                {item.phone && <Text className="text-neutral-500 dark:text-neutral-400 text-xs">{item.phone}</Text>}
              </View>
              <CustomerBalanceBadge balance={item.balance} symbol={symbol} />
            </Card>
          </Pressable>
        )}
      />
    </Screen>
  );
}
