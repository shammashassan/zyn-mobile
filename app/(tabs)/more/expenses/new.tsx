import * as React from 'react';
import { View, Pressable } from 'react-native';
import { router } from 'expo-router';
import { X } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { ExpenseForm, expenseToFormValues, type ExpenseFormValues } from '@/components/expenses/expense-form';
import { useCreateExpense } from '@/hooks/useExpenses';

export default function NewExpense() {
  const createExpense = useCreateExpense();

  async function handleSubmit(values: ExpenseFormValues) {
    await createExpense.mutateAsync({
      categoryId: values.categoryId,
      supplierId: values.supplierId,
      description: values.description.trim(),
      amount: parseFloat(values.amount) || 0,
      paymentMethod: values.paymentMethod,
      receiptPath: values.receiptPath,
      date: values.date,
      notes: values.notes.trim() || null,
    });
    router.back();
  }

  return (
    <Screen>
      <View className="flex-row items-center justify-between px-4 pt-2 pb-2">
        <Text className="text-lg font-semibold">New Expense</Text>
        <Pressable onPress={() => router.back()} className="p-2">
          <X size={20} color="#64748b" />
        </Pressable>
      </View>
      <ExpenseForm
        initial={expenseToFormValues()}
        onSubmit={handleSubmit}
        submitting={createExpense.isPending}
        submitLabel="Save"
      />
    </Screen>
  );
}
