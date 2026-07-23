import * as React from 'react';
import { useState } from 'react';
import { View, Pressable, ScrollView } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Camera, Search } from 'lucide-react-native';
import { Text } from '@/components/ui/text';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useExpenseCategories } from '@/hooks/useExpenses';
import { useSuppliers } from '@/hooks/useSuppliers';
import { getCategoryIcon } from '@/lib/category-icons';
import { cn } from '@/lib/utils';
import type { Expense } from '@/db/schema';

const PAYMENT_METHODS = ['cash', 'card', 'transfer'] as const;

export interface ExpenseFormValues {
  amount: string;
  categoryId: string | null;
  description: string;
  date: number;
  paymentMethod: (typeof PAYMENT_METHODS)[number];
  supplierId: string | null;
  supplierName: string;
  receiptPath: string | null;
  notes: string;
}

export function expenseToFormValues(e?: Expense): ExpenseFormValues {
  return {
    amount: e?.amount ? String(e.amount) : '',
    categoryId: e?.categoryId ?? null,
    description: e?.description ?? '',
    date: e?.date ?? Date.now(),
    paymentMethod: (e?.paymentMethod as ExpenseFormValues['paymentMethod']) ?? 'cash',
    supplierId: e?.supplierId ?? null,
    supplierName: '',
    receiptPath: e?.receiptPath ?? null,
    notes: e?.notes ?? '',
  };
}

export function ExpenseForm({
  initial,
  onSubmit,
  submitting,
  submitLabel,
}: {
  initial: ExpenseFormValues;
  onSubmit: (values: ExpenseFormValues) => void;
  submitting?: boolean;
  submitLabel: string;
}) {
  const [values, setValues] = useState(initial);
  const [supplierSearch, setSupplierSearch] = useState('');
  const [showSupplierSearch, setShowSupplierSearch] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: categories } = useExpenseCategories();
  const { data: suppliers } = useSuppliers({ search: supplierSearch });

  function set<K extends keyof ExpenseFormValues>(key: K, value: ExpenseFormValues[K]) {
    setValues((v) => ({ ...v, [key]: value }));
  }

  async function captureReceipt() {
    const result = await ImagePicker.launchCameraAsync({ quality: 0.6, allowsEditing: true });
    if (!result.canceled && result.assets[0]) {
      set('receiptPath', result.assets[0].uri);
    }
  }

  function handleSubmit() {
    const amount = parseFloat(values.amount);
    if (!amount || amount <= 0) {
      setError('Enter a valid amount');
      return;
    }
    if (!values.categoryId) {
      setError('Select a category');
      return;
    }
    if (!values.description.trim()) {
      setError('Add a short description');
      return;
    }
    setError(null);
    onSubmit(values);
  }

  return (
    <View className="flex-1">
      <ScrollView className="flex-1 px-4" keyboardShouldPersistTaps="handled">
        <Input
          placeholder="0"
          value={values.amount}
          onChangeText={(v) => set('amount', v)}
          keyboardType="decimal-pad"
          autoFocus
          className="text-4xl font-bold h-20 text-center mb-6 border-0 bg-transparent"
        />

        <Text className="text-sm font-medium mb-2 text-neutral-700 dark:text-neutral-300">Category</Text>
        <View className="flex-row flex-wrap gap-2 mb-5">
          {(categories ?? []).map((c) => {
            const Icon = getCategoryIcon(c.icon);
            const selected = values.categoryId === c.id;
            return (
              <Pressable
                key={c.id}
                onPress={() => set('categoryId', c.id)}
                className={cn(
                  'flex-row items-center gap-1.5 rounded-full border px-3 py-2',
                  selected
                    ? 'border-primary bg-primary-light dark:bg-primary-dark/20'
                    : 'border-border dark:border-border-dark bg-white dark:bg-surface-dark',
                )}
              >
                <Icon size={14} color={selected ? '#2563eb' : '#64748b'} />
                <Text className={cn('text-sm', selected ? 'text-primary dark:text-blue-400 font-semibold' : 'text-neutral-700 dark:text-neutral-300')}>{c.name}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text className="text-sm font-medium mb-2 text-neutral-700 dark:text-neutral-300">Description</Text>
        <Input
          value={values.description}
          onChangeText={(v) => set('description', v)}
          placeholder="What was this for?"
          className="mb-5"
        />

        <Text className="text-sm font-medium mb-2 text-neutral-700 dark:text-neutral-300">Payment</Text>
        <View className="flex-row gap-2 mb-5">
          {PAYMENT_METHODS.map((m) => (
            <Pressable
              key={m}
              onPress={() => set('paymentMethod', m)}
              className={cn(
                'flex-1 items-center rounded-btn border py-2.5 capitalize',
                values.paymentMethod === m
                  ? 'border-primary bg-primary-light dark:bg-primary-dark/20'
                  : 'border-border dark:border-border-dark bg-white dark:bg-surface-dark',
              )}
            >
              <Text className={values.paymentMethod === m ? 'text-primary dark:text-blue-400 font-semibold text-xs' : 'text-neutral-700 dark:text-neutral-300 text-xs'}>
                {m}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text className="text-sm font-medium mb-2 text-neutral-700 dark:text-neutral-300">Supplier (optional)</Text>
        {values.supplierId ? (
          <View className="flex-row items-center justify-between rounded-input border border-border dark:border-border-dark bg-white dark:bg-surface-dark px-3 py-3 mb-5">
            <Text>{suppliers?.find((s) => s.id === values.supplierId)?.name ?? 'Selected'}</Text>
            <Pressable onPress={() => set('supplierId', null)}>
              <Text className="text-primary dark:text-blue-400 text-sm">Clear</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <Pressable
              onPress={() => setShowSupplierSearch((s) => !s)}
              className="flex-row items-center gap-2 rounded-input border border-border dark:border-border-dark bg-white dark:bg-surface-dark px-3 py-3 mb-2"
            >
              <Search size={14} color="#64748b" />
              <Text className="text-neutral-500 dark:text-neutral-400">Tap to search suppliers</Text>
            </Pressable>
            {showSupplierSearch && (
              <View className="mb-5">
                <Input value={supplierSearch} onChangeText={setSupplierSearch} placeholder="Search…" className="mb-2" />
                {(suppliers ?? []).slice(0, 5).map((s) => (
                  <Pressable
                    key={s.id}
                    onPress={() => {
                      set('supplierId', s.id);
                      setShowSupplierSearch(false);
                    }}
                    className="py-2 border-b border-border dark:border-border-dark"
                  >
                    <Text>{s.name}</Text>
                  </Pressable>
                ))}
              </View>
            )}
          </>
        )}

        <Text className="text-sm font-medium mb-2 text-neutral-700 dark:text-neutral-300">Receipt Photo (optional)</Text>
        <Pressable
          onPress={captureReceipt}
          className="h-24 w-24 items-center justify-center rounded-card bg-neutral-100 dark:bg-neutral-700 mb-6"
        >
          <Camera size={22} color="#94a3b8" />
        </Pressable>

        {error && <Text className="text-danger text-sm mb-4">{error}</Text>}
      </ScrollView>

      <View className="px-4 pb-6 pt-3">
        <Button onPress={handleSubmit} loading={submitting}>
          <Text>{submitLabel}</Text>
        </Button>
      </View>
    </View>
  );
}
