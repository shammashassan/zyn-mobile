import * as React from 'react';
import { View, FlatList, Pressable } from 'react-native';
import { router } from 'expo-router';
import { useColorScheme } from 'nativewind';
import { Plus, UserCog, ChevronLeft } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Card } from '@/components/ui/card';
import { useEmployees } from '@/hooks/useEmployees';
import { useSettings } from '@/hooks/useSettings';
import { formatMoney } from '@/lib/currency';

export default function EmployeesIndex() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { data: employees, isLoading } = useEmployees();
  const { data: settings } = useSettings();
  const symbol = settings?.currency_symbol ?? '₹';

  return (
    <Screen>
      <View className="flex-row items-center justify-between px-4 pt-2 pb-2">
        <View className="flex-row items-center">
          <Pressable onPress={() => router.back()} className="p-2 -ml-2">
            <ChevronLeft size={22} color={isDark ? '#f8fafc' : '#0f172a'} />
          </Pressable>
          <Text className="text-lg font-semibold ml-1 text-neutral-900 dark:text-neutral-50">Salary & Payroll</Text>
        </View>
        <Pressable
          onPress={() => router.push('/more/salary/new')}
          className="h-10 w-10 items-center justify-center rounded-full bg-primary"
        >
          <Plus size={20} color="#fff" />
        </Pressable>
      </View>

      <FlatList
        data={employees ?? []}
        keyExtractor={(e) => e.id}
        contentContainerClassName="px-4 pb-8"
        ListEmptyComponent={
          !isLoading ? (
            <View className="items-center py-16">
              <UserCog size={32} color="#94a3b8" />
              <Text className="text-neutral-500 dark:text-neutral-400 mt-3">No employees yet</Text>
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <Pressable onPress={() => router.push(`/more/salary/${item.id}`)} className="mb-3">
            <Card className="flex-row items-center justify-between">
              <View>
                <Text className="font-semibold text-neutral-900 dark:text-neutral-50">{item.name}</Text>
                {item.role && <Text className="text-neutral-500 dark:text-neutral-400 text-xs">{item.role}</Text>}
              </View>
              <Text className="font-medium text-neutral-900 dark:text-neutral-50">
                {formatMoney(item.baseSalary, symbol)}/{item.salaryType === 'monthly' ? 'mo' : item.salaryType}
              </Text>
            </Card>
          </Pressable>
        )}
      />
    </Screen>
  );
}
