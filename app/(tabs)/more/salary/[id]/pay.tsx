import * as React from 'react';
import { useState } from 'react';
import { View, Pressable, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { X, CheckCircle2 } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

import { PrintActionSheet } from '@/components/shared/print-action-sheet';
import { useEmployee, usePaySalary, useSalaryPayment } from '@/hooks/useEmployees';
import { usePrintPaySlip, useSharePaySlipPDF } from '@/hooks/usePrinting';
import { useSettings } from '@/hooks/useSettings';
import { formatMoney } from '@/lib/currency';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

const METHODS = ['cash', 'card', 'transfer'] as const;

export default function PaySalary() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: employee } = useEmployee(id);
  const { data: settings } = useSettings();
  const symbol = settings?.currency_symbol ?? '₹';

  const [bonus, setBonus] = useState('0');
  const [deduction, setDeduction] = useState('0');
  const [method, setMethod] = useState<(typeof METHODS)[number]>('cash');
  const [paidId, setPaidId] = useState<string | null>(null);
  const [showPrintSheet, setShowPrintSheet] = useState(false);

  const paySalary = usePaySalary();
  const { data: paidPayment } = useSalaryPayment(paidId ?? undefined);
  const printSlip = usePrintPaySlip();
  const sharePdf = useSharePaySlipPDF();

  if (!employee) {
    return (
      <Screen>
        <Text className="text-neutral-500 text-center mt-10">Loading…</Text>
      </Screen>
    );
  }

  const bonusValue = parseFloat(bonus) || 0;
  const deductionValue = parseFloat(deduction) || 0;
  const net = employee.baseSalary + bonusValue - deductionValue;

  async function submit() {
    const now = new Date();
    const periodLabel = format(now, 'MMMM yyyy');
    const periodStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const periodEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0).getTime();

    const payment = await paySalary.mutateAsync({
      employeeId: employee!.id,
      periodLabel,
      periodStart,
      periodEnd,
      baseSalary: employee!.baseSalary,
      bonuses: bonusValue,
      deductions: deductionValue,
      paymentMethod: method,
    });
    setPaidId(payment.id);
    setShowPrintSheet(true);
  }

  const paymentWithEmployee = paidPayment && employee ? { ...paidPayment, employee } : null;

  if (paidId && paymentWithEmployee) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center px-6">
          <CheckCircle2 size={64} color="#16a34a" />
          <Text className="text-2xl font-bold mt-4">Salary Paid</Text>
          <Text className="text-neutral-500 mt-1">{paymentWithEmployee.periodLabel}</Text>
          <Text className="text-3xl font-bold mt-4">{formatMoney(paymentWithEmployee.netSalary, symbol)}</Text>

          <View className="flex-row gap-3 mt-10 w-full">
            <Button variant="outline" className="flex-1" onPress={() => router.replace(`/more/salary/${employee.id}`)}>
              <Text>Done</Text>
            </Button>
            <Button className="flex-1" onPress={() => setShowPrintSheet(true)}>
              <Text>Print / Share</Text>
            </Button>
          </View>
        </View>

        <PrintActionSheet
          visible={showPrintSheet}
          onClose={() => setShowPrintSheet(false)}
          printing={printSlip.isPending}
          sharingPdf={sharePdf.isPending}
          onPrintThermal={async () => {
            await printSlip.mutateAsync(paymentWithEmployee);
            setShowPrintSheet(false);
          }}
          onSharePDF={async () => {
            await sharePdf.mutateAsync(paymentWithEmployee);
            setShowPrintSheet(false);
          }}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
        <View className="flex-row items-center justify-between px-4 pt-2 pb-2">
          <Text className="text-lg font-semibold">Pay {employee.name}</Text>
          <Pressable onPress={() => router.back()} className="p-2">
            <X size={20} color="#64748b" />
          </Pressable>
        </View>

        <ScrollView className="flex-1 px-4" keyboardShouldPersistTaps="handled">
          <Text className="text-neutral-500 mb-1">Pay Salary for {format(new Date(), 'MMMM yyyy')}</Text>

          <View className="flex-row justify-between py-2">
            <Text className="text-neutral-500">Base</Text>
            <Text className="font-medium">{formatMoney(employee.baseSalary, symbol)}</Text>
          </View>

          <Text className="text-sm font-medium mb-2 mt-3 text-neutral-700">+ Bonus</Text>
          <Input value={bonus} onChangeText={setBonus} keyboardType="decimal-pad" className="mb-4" />

          <Text className="text-sm font-medium mb-2 text-neutral-700">- Deduction</Text>
          <Input value={deduction} onChangeText={setDeduction} keyboardType="decimal-pad" className="mb-4" />

          <View className="h-px bg-border dark:bg-border-dark my-2" />
          <View className="flex-row justify-between py-2">
            <Text className="font-semibold text-lg">Net</Text>
            <Text className="font-bold text-xl">{formatMoney(net, symbol)}</Text>
          </View>

          <Text className="text-sm font-medium mb-2 mt-4 text-neutral-700">Payment Method</Text>
          <View className="flex-row gap-2 mb-6">
            {METHODS.map((m) => (
              <Pressable
                key={m}
                onPress={() => setMethod(m)}
                className={cn(
                  'flex-1 items-center rounded-btn border py-2.5 capitalize',
                  method === m ? 'border-primary bg-primary-light' : 'border-border',
                )}
              >
                <Text className={method === m ? 'text-primary font-semibold text-sm' : 'text-sm'}>{m}</Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>

        <View className="px-4 pb-6 pt-3">
          <Button onPress={submit} loading={paySalary.isPending}>
            <Text>Pay {formatMoney(net, symbol)} ✓</Text>
          </Button>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
