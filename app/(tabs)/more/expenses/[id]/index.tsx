import * as React from 'react';
import { useState } from 'react';
import { View, Pressable, Image, Modal } from 'react-native';
import { useLocalSearchParams, router, type Href } from 'expo-router';
import {
  ChevronLeft,
  Calendar,
  CreditCard,
  Building2,
  FileText,
  Trash2,
  X,
  Maximize2,
  Pencil,
} from 'lucide-react-native';
import { ScrollScreen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { AlertModal } from '@/components/shared/alert-modal';
import { useExpense, useExpenseCategories, useDeleteExpense } from '@/hooks/useExpenses';
import { useSuppliers } from '@/hooks/useSuppliers';
import { useSettings } from '@/hooks/useSettings';
import { useTranslation } from '@/lib/i18n';
import { getCategoryIcon } from '@/lib/category-icons';
import { formatMoney } from '@/lib/currency';
import { format } from 'date-fns';
import { PageHeader } from '@/components/shared/page-header';
import { cn } from '@/lib/utils';

export default function ExpenseDetail() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: expense, isLoading } = useExpense(id);
  const { data: categories } = useExpenseCategories();
  const { data: suppliers } = useSuppliers();
  const { data: settings } = useSettings();
  const deleteExpense = useDeleteExpense();

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [fullImageVisible, setFullImageVisible] = useState(false);

  const symbol = settings?.currency_symbol ?? '₹';

  const category = categories?.find((c) => c.id === expense?.categoryId);
  const supplier = suppliers?.find((s) => s.id === expense?.supplierId);
  const getCategoryName = (name: string | undefined) => {
    if (!name) return t('expenses.generalExpense');
    const key = `expenses.categories.${name.toLowerCase()}`;
    const translated = t(key as any);
    return translated !== key ? translated : name;
  };
  const categoryName = getCategoryName(category?.name);

  if (isLoading || !expense) {
    return (
      <ScrollScreen>
        <Text className="text-xs font-medium text-muted-foreground text-center mt-10">
          {t('expenses.loadingDetails')}
        </Text>
      </ScrollScreen>
    );
  }

  async function handleDelete() {
    await deleteExpense.mutateAsync(expense!.id);
    setShowDeleteModal(false);
    router.replace('/more/expenses');
  }

  const CategoryIcon = getCategoryIcon(category?.icon);

  return (
    <ScrollScreen contentContainerClassName="px-4 pt-2 pb-8">
      <PageHeader
        title={expense.description}
        subtitle={`${categoryName} · ${format(expense.date, 'dd MMM yyyy')}`}
        showBack
        actionIcon={Pencil}
        actionVariant="outline"
        actionLabel={t('expenses.editExpenseTitle')}
        onAction={() => router.push(`/more/expenses/${expense.id}/edit` as Href)}
        onBack={() => router.navigate('/(tabs)/more/expenses')}
        className="px-0 pb-3"
      />

      {/* Hero Overview Card */}
      <View className="items-center my-4 rounded-3xl border border-border bg-card p-6 shadow-sm">
        <View className="h-16 w-16 rounded-2xl bg-primary/10 items-center justify-center mb-3">
          <Icon as={CategoryIcon} size={32} className="text-primary" />
        </View>

        <Text className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">
          {categoryName}
        </Text>

        <Text className="text-3xl font-extrabold text-destructive mb-2">
          -{formatMoney(expense.amount, symbol)}
        </Text>

        <Text className="text-base font-bold text-foreground text-center mb-3">
          {expense.description}
        </Text>

        <View className="flex-row items-center gap-2 pt-3 border-t border-border w-full justify-center">
          <View className="flex-row items-center gap-1">
            <Icon as={Calendar} size={14} className="text-muted-foreground" />
            <Text className="text-xs font-medium text-muted-foreground">
              {format(expense.date, 'EEEE, MMM dd, yyyy')}
            </Text>
          </View>
        </View>
      </View>

      {/* Expense Specifications Card */}
      <Card className="mb-4 rounded-3xl p-4 border border-border bg-card">
        <Text className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
          {t('expenses.paymentAndVendorInfo')}
        </Text>

        <View
          className={cn(
            'flex-row items-center justify-between',
            (supplier || expense.notes) ? 'mb-3 pb-2.5 border-b border-border' : ''
          )}
        >
          <View className="flex-row items-center gap-2">
            <Icon as={CreditCard} size={16} className="text-muted-foreground" />
            <Text className="text-xs font-medium text-muted-foreground">{t('expenses.paymentMethod')}</Text>
          </View>
          <Text className="text-sm font-bold text-foreground capitalize">
            {expense.paymentMethod}
          </Text>
        </View>

        {supplier && (
          <View
            className={cn(
              'flex-row items-center justify-between',
              expense.notes ? 'mb-3 pb-2.5 border-b border-border' : ''
            )}
          >
            <View className="flex-row items-center gap-2">
              <Icon as={Building2} size={16} className="text-muted-foreground" />
              <Text className="text-xs font-medium text-muted-foreground">{t('expenses.linkedVendor')}</Text>
            </View>
            <Text className="text-sm font-bold text-foreground">
              {supplier.name}
            </Text>
          </View>
        )}

        {expense.notes && (
          <View className="pt-1">
            <View className="flex-row items-center gap-2 mb-1">
              <Icon as={FileText} size={14} className="text-muted-foreground" />
              <Text className="text-xs font-medium text-muted-foreground">{t('common.notes')}</Text>
            </View>
            <Text className="text-xs text-foreground font-medium pl-5">
              {expense.notes}
            </Text>
          </View>
        )}
      </Card>

      {/* Receipt Photo Card */}
      {expense.receiptPath && (
        <Card className="mb-6 rounded-3xl p-4 border border-border bg-card">
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              {t('expenses.attachedReceiptPhoto')}
            </Text>
            <Pressable
              onPress={() => setFullImageVisible(true)}
              className="flex-row items-center gap-1 px-2 py-1 rounded-lg bg-muted"
            >
              <Icon as={Maximize2} size={12} className="text-primary" />
              <Text className="text-[10px] font-bold text-primary">{t('expenses.viewFull')}</Text>
            </Pressable>
          </View>

          <Pressable onPress={() => setFullImageVisible(true)} className="rounded-2xl overflow-hidden active:opacity-90">
            <Image
              source={{ uri: expense.receiptPath }}
              className="h-48 w-full rounded-2xl"
              resizeMode="cover"
            />
          </Pressable>
        </Card>
      )}

      {/* Delete Expense Action */}
      <Button
        variant="outline"
        onPress={() => setShowDeleteModal(true)}
        loading={deleteExpense.isPending}
        className="min-h-[48px] py-2.5 rounded-2xl border-destructive/30 bg-destructive/10 mt-2"
      >
        <View className="flex-row items-center justify-center gap-2">
          <Icon as={Trash2} size={16} className="text-destructive" />
          <Text className="font-bold text-destructive text-center flex-shrink" numberOfLines={2}>{t('expenses.deleteRecord')}</Text>
        </View>
      </Button>

      {/* Delete Confirmation Modal */}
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

      {/* Full Screen Image Modal */}
      {expense.receiptPath && (
        <Modal visible={fullImageVisible} transparent animationType="fade">
          <View className="flex-1 bg-black/90 items-center justify-center p-4 relative">
            <Pressable
              onPress={() => setFullImageVisible(false)}
              className="absolute top-12 right-6 h-11 w-11 items-center justify-center rounded-full bg-white/20 z-10"
            >
              <Icon as={X} size={24} className="text-white" />
            </Pressable>
            <Image
              source={{ uri: expense.receiptPath }}
              className="h-5/6 w-full rounded-2xl"
              resizeMode="contain"
            />
          </View>
        </Modal>
      )}
    </ScrollScreen>
  );
}
