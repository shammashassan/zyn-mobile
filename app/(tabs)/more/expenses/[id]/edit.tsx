import * as React from 'react';
import { useState } from 'react';
import { View, Pressable } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { ChevronLeft, Trash2 } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Icon } from '@/components/ui/icon';
import { AlertModal } from '@/components/shared/alert-modal';
import { ExpenseForm, expenseToFormValues, type ExpenseFormValues } from '@/components/expenses/expense-form';
import { useExpense, useUpdateExpense, useDeleteExpense } from '@/hooks/useExpenses';
import { useFormBackHandler } from '@/hooks/useFormBackHandler';
import { useTranslation } from '@/lib/i18n';

export default function EditExpense() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: expense } = useExpense(id);
  const updateExpense = useUpdateExpense();
  const deleteExpense = useDeleteExpense();
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  useFormBackHandler('/more/expenses');

  if (!expense) {
    return (
      <Screen>
        <Text className="text-muted-foreground text-center mt-10">{t('expenses.loadingDetails')}</Text>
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

  async function handleDelete() {
    await deleteExpense.mutateAsync(expense!.id);
    setShowDeleteModal(false);
    router.replace('/more/expenses');
  }

  return (
    <Screen>
      {/* Standardized Header Top Bar */}
      <View className="flex-row items-center justify-between px-4 pt-2 pb-3 border-b border-border">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
          onPress={() => router.back()}
          className="h-10 w-10 items-center justify-center rounded-xl bg-card border border-border active:scale-95"
        >
          <Icon as={ChevronLeft} size={20} className="text-foreground" />
        </Pressable>

        <Text className="text-base font-bold text-foreground">{t('expenses.editExpenseTitle')}</Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('expenses.deleteRecord')}
          onPress={() => setShowDeleteModal(true)}
          className="h-10 w-10 items-center justify-center rounded-xl bg-destructive/10 active:scale-95"
        >
          <Icon as={Trash2} size={18} className="text-destructive" />
        </Pressable>
      </View>

      <ExpenseForm
        initial={expenseToFormValues(expense)}
        onSubmit={handleSubmit}
        submitting={updateExpense.isPending}
        submitLabel={t('expenses.saveExpenseChanges')}
      />

      <AlertModal
        visible={showDeleteModal}
        title={t('expenses.deleteTitle')}
        message={t('expenses.deleteMessage')}
        type="danger"
        confirmText={t('common.delete')}
        cancelText={t('common.cancel')}
        onConfirm={handleDelete}
        onCancel={() => setShowDeleteModal(false)}
      />
    </Screen>
  );
}
