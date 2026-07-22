import * as React from 'react';
import { View, Pressable, Alert } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { X, Trash2 } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { ExpenseForm, expenseToFormValues, type ExpenseFormValues } from '@/components/expenses/expense-form';
import { useExpense, useUpdateExpense, useDeleteExpense } from '@/hooks/useExpenses';

export default function EditExpense() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: expense } = useExpense(id);
  const updateExpense = useUpdateExpense();
  const deleteExpense = useDeleteExpense();

  if (!expense) {
    return (
      <Screen>
        <Text className="text-neutral-500 text-center mt-10">Loading…</Text>
      </Screen>
    );
  }

  async function handleSubmit(values: ExpenseFormValues) {
    await updateExpense.mutateAsync({
      id: expense!.id,
      data: {
        categoryId: values.categoryId,
        supplierId: values.supplierId,
        description: values.description.trim(),
        amount: parseFloat(values.amount) || 0,
        paymentMethod: values.paymentMethod,
        receiptPath: values.receiptPath,
        date: values.date,
        notes: values.notes.trim() || null,
      },
    });
    router.back();
  }

  function confirmDelete() {
    Alert.alert('Delete expense?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteExpense.mutateAsync(expense!.id);
          router.back();
        },
      },
    ]);
  }

  return (
    <Screen>
      <View className="flex-row items-center justify-between px-4 pt-2 pb-2">
        <Text className="text-lg font-semibold">Edit Expense</Text>
        <View className="flex-row gap-3">
          <Pressable onPress={confirmDelete} className="p-2">
            <Trash2 size={20} color="#dc2626" />
          </Pressable>
          <Pressable onPress={() => router.back()} className="p-2">
            <X size={20} color="#64748b" />
          </Pressable>
        </View>
      </View>
      <ExpenseForm
        initial={expenseToFormValues(expense)}
        onSubmit={handleSubmit}
        submitting={updateExpense.isPending}
        submitLabel="Save Changes"
      />
    </Screen>
  );
}
