import * as React from 'react';
import { View, Pressable } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useColorScheme } from 'nativewind';
import { ChevronLeft, Wallet } from 'lucide-react-native';
import { ScrollScreen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useEmployee, useEmployeeSalaryHistory } from '@/hooks/useEmployees';
import { useSettings } from '@/hooks/useSettings';
import { formatMoney } from '@/lib/currency';
import { format } from 'date-fns';

export default function EmployeeProfile() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: employee } = useEmployee(id);
  const { data: history } = useEmployeeSalaryHistory(id);
  const { data: settings } = useSettings();
  const symbol = settings?.currency_symbol ?? '₹';

  if (!employee) {
    return (
      <ScrollScreen>
        <Text className="text-neutral-500 text-center mt-10">Loading…</Text>
      </ScrollScreen>
    );
  }

  return (
    <ScrollScreen>
      <View className="flex-row items-center pt-2 pb-4">
        <Pressable onPress={() => router.back()} className="p-2 -ml-2">
          <ChevronLeft size={22} color={isDark ? '#f8fafc' : '#0f172a'} />
        </Pressable>
      </View>

      <View className="mb-4">
        <Text className="text-xl font-bold">{employee.name}</Text>
        {employee.role && <Text className="text-neutral-500">{employee.role}</Text>}
        {employee.phone && <Text className="text-neutral-500">{employee.phone}</Text>}
      </View>

      <Card className="mb-6">
        <Text className="text-neutral-500 text-sm">Salary</Text>
        <Text className="text-2xl font-bold">
          {formatMoney(employee.baseSalary, symbol)}
          <Text className="text-base font-normal text-neutral-500">/{employee.salaryType}</Text>
        </Text>
      </Card>

      <Button className="mb-6" onPress={() => router.push(`/more/salary/${employee.id}/pay`)}>
        <View className="flex-row items-center gap-2">
          <Wallet size={16} color="#fff" />
          <Text>Pay Salary</Text>
        </View>
      </Button>

      <Text className="text-lg font-semibold mb-3">Payment History</Text>
      <Card className="mb-8">
        {(history?.length ?? 0) === 0 && <Text className="text-neutral-500">No payments yet</Text>}
        {history?.map((h, idx) => (
          <View
            key={h.id}
            className={
              idx < (history?.length ?? 0) - 1
                ? 'flex-row items-center justify-between py-2.5 border-b border-border dark:border-border-dark'
                : 'flex-row items-center justify-between py-2.5'
            }
          >
            <View>
              <Text className="font-medium">{h.periodLabel}</Text>
              <Text className="text-xs text-neutral-500">{format(h.paymentDate, 'dd MMM yyyy')}</Text>
            </View>
            <Text className="font-semibold text-success">{formatMoney(h.netSalary, symbol)}</Text>
          </View>
        ))}
      </Card>
    </ScrollScreen>
  );
}
