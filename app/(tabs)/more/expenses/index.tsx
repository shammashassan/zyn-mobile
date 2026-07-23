import * as React from 'react';
import { View, FlatList, Pressable } from 'react-native';
import { router } from 'expo-router';
import { useColorScheme } from 'nativewind';
import { Plus, Receipt, ChevronLeft } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Card } from '@/components/ui/card';
import { useExpenses, useExpenseCategories } from '@/hooks/useExpenses';
import { useSettings } from '@/hooks/useSettings';
import { getCategoryIcon } from '@/lib/category-icons';
import { formatMoney } from '@/lib/currency';
import { format } from 'date-fns';

export default function ExpensesIndex() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { data: expenses, isLoading } = useExpenses();
  const { data: categories } = useExpenseCategories();
  const { data: settings } = useSettings();
  const symbol = settings?.currency_symbol ?? '₹';

  const total = (expenses ?? []).reduce((sum, e) => sum + e.amount, 0);

  return (
    <Screen>
      <View className="flex-row items-center justify-between px-4 pt-2 pb-2">
        <View className="flex-row items-center">
          <Pressable onPress={() => router.back()} className="p-2 -ml-2">
            <ChevronLeft size={22} color={isDark ? '#f8fafc' : '#0f172a'} />
          </Pressable>
          <Text className="text-lg font-semibold ml-1 text-neutral-900 dark:text-neutral-50">Expenses</Text>
        </View>
        <Pressable
          onPress={() => router.push('/more/expenses/new')}
          className="h-10 w-10 items-center justify-center rounded-full bg-primary"
        >
          <Plus size={20} color="#fff" />
        </Pressable>
      </View>

      <View className="px-4 mb-3">
        <Card>
          <Text className="text-neutral-500 dark:text-neutral-400 text-sm">Total</Text>
          <Text className="text-2xl font-bold text-neutral-900 dark:text-neutral-50">{formatMoney(total, symbol)}</Text>
        </Card>
      </View>

      <FlatList
        data={expenses ?? []}
        keyExtractor={(e) => e.id}
        contentContainerClassName="px-4 pb-8"
        ListEmptyComponent={
          !isLoading ? (
            <View className="items-center py-16">
              <Receipt size={32} color="#94a3b8" />
              <Text className="text-neutral-500 dark:text-neutral-400 mt-3">No expenses logged yet</Text>
            </View>
          ) : null
        }
        renderItem={({ item }) => {
          const category = categories?.find((c) => c.id === item.categoryId);
          const Icon = getCategoryIcon(category?.icon);
          return (
            <Pressable onPress={() => router.push(`/more/expenses/${item.id}/edit`)} className="mb-2">
              <Card className="flex-row items-center gap-3">
                <View className="h-10 w-10 items-center justify-center rounded-full bg-primary-light dark:bg-primary-dark/20">
                  <Icon size={18} color={isDark ? '#60a5fa' : '#2563eb'} />
                </View>
                <View className="flex-1">
                  <Text className="font-medium text-neutral-900 dark:text-neutral-50" numberOfLines={1}>
                    {item.description}
                  </Text>
                  <Text className="text-xs text-neutral-500 dark:text-neutral-400">
                    {format(item.date, 'dd MMM')} · {item.paymentMethod}
                  </Text>
                </View>
                <Text className="font-semibold text-danger">-{formatMoney(item.amount, symbol)}</Text>
              </Card>
            </Pressable>
          );
        }}
      />
    </Screen>
  );
}
