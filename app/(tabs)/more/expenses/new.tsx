import * as React from 'react';
import { View, Pressable } from 'react-native';
import { router } from 'expo-router';
import { useColorScheme } from 'nativewind';
import { X, Receipt } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { ExpenseForm, expenseToFormValues, type ExpenseFormValues } from '@/components/expenses/expense-form';
import { useCreateExpense } from '@/hooks/useExpenses';
import { useFormBackHandler } from '@/hooks/useFormBackHandler';
import { useTranslation } from '@/lib/i18n';
import { PageHeader } from '@/components/shared/page-header';

export default function NewExpense() {
  const { t } = useTranslation();
  const createExpense = useCreateExpense();
  useFormBackHandler('/more/expenses');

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
    router.replace('/more/expenses');
  }

  return (
    <Screen>
      <PageHeader 
        title={t('expenses.logNewExpenseTitle')} 
        showBack
        onBack={() => router.replace('/more/expenses')}
        className="px-4 pb-3 border-b border-border"
      />
      <ExpenseForm
        initial={expenseToFormValues()}
        onSubmit={handleSubmit}
        submitting={createExpense.isPending}
        submitLabel={t('expenses.saveExpenseRecord')}
      />
    </Screen>
  );
}
