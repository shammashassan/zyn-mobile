import * as React from 'react';
import { useState } from 'react';
import { View, Pressable } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import {
  ChevronLeft,
  ShoppingCart,
  Wallet,
  FileText,
  Phone,
  User,
  ChevronRight,
  Pencil,
} from 'lucide-react-native';
import { ScrollScreen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Icon } from '@/components/ui/icon';
import { RecordPaymentModal } from '@/components/shared/record-payment-modal';
import {
  useSupplier,
  useSupplierPurchases,
  useSupplierPayments,
  useRecordSupplierPayment,
} from '@/hooks/useSuppliers';
import { useSettings } from '@/hooks/useSettings';
import { useTranslation } from '@/lib/i18n';
import { formatSupplierBalanceBadgeText } from '@/components/suppliers/supplier-summary';
import { formatMoney } from '@/lib/currency';
import { format } from 'date-fns';
import { PageHeader } from '@/components/shared/page-header';
import { cn } from '@/lib/utils';

export default function SupplierProfile() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: supplier } = useSupplier(id);
  const { data: purchases } = useSupplierPurchases(id);
  const { data: paymentHistory } = useSupplierPayments(id);
  const { data: settings } = useSettings();
  const symbol = settings?.currency_symbol ?? '₹';
  const recordPayment = useRecordSupplierPayment();
  const [showPayment, setShowPayment] = useState(false);

  if (!supplier) {
    return (
      <ScrollScreen>
        <Text className="text-muted-foreground text-center mt-10">{t('suppliers.loadingProfile')}</Text>
      </ScrollScreen>
    );
  }

  const initials = supplier.name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const isOwed = supplier.balance < 0;
  const hasCredit = supplier.balance > 0;

  return (
    <ScrollScreen contentContainerClassName="px-4 pt-2 pb-8">
      <PageHeader
        title={supplier.name}
        subtitle={`${supplier.name || t('suppliers.vendorProfile')} · ${t('suppliers.accountsAndLedger')}`}
        showBack
        actionIcon={Pencil}
        actionVariant="outline"
        actionLabel={t('suppliers.editSupplier')}
        onAction={() => router.push(`/more/suppliers/${supplier.id}/edit` as any)}
        onBack={() => router.navigate('/(tabs)/more/suppliers')}
        className="px-0 pb-3"
      />

      {/* Supplier Hero Card */}
      <View className="items-center my-4 rounded-3xl border border-border bg-card p-5 shadow-sm">
        <View className="h-16 w-16 rounded-2xl bg-primary/10 items-center justify-center mb-3">
          <Text className="text-2xl font-extrabold text-primary">{initials}</Text>
        </View>

        <Text className="text-xl font-extrabold text-foreground text-center mb-1">
          {supplier.name}
        </Text>

        <View
          className={cn( 'rounded-full px-3 py-1 mb-3 self-center', isOwed ? 'bg-warning/10' : hasCredit ? 'bg-primary/10' : 'bg-muted' )}
        >
          <Text
            numberOfLines={1}
            className={cn( 'text-xs font-bold text-center', isOwed ? 'text-warning' : hasCredit ? 'text-primary' : 'text-muted-foreground' )}
          >
            {formatSupplierBalanceBadgeText(supplier.balance, symbol, t)}
          </Text>
        </View>

        <View className="items-center gap-1.5 pt-2 border-t border-border w-full">
          {supplier.contactPerson && (
            <View className="flex-row items-center gap-1.5">
              <Icon as={User} size={14} className="text-muted-foreground" />
              <Text className="text-xs font-medium text-muted-foreground">
                {t('suppliers.contactLabel', { name: supplier.contactPerson })}
              </Text>
            </View>
          )}
          {supplier.phone && (
            <View className="flex-row items-center gap-1.5">
              <Icon as={Phone} size={14} className="text-muted-foreground" />
              <Text className="text-xs font-medium text-muted-foreground">{supplier.phone}</Text>
            </View>
          )}
        </View>
      </View>

      {/* Quick Action Buttons */}
      <View className="flex-row gap-3 mb-4">
        <Button
          className="flex-1 h-12 rounded-2xl bg-primary"
          onPress={() => router.navigate({ pathname: '/(tabs)/more/purchases/new', params: { supplierId: supplier.id } })}
        >
          <View className="flex-row items-center justify-center gap-2">
            <Icon as={ShoppingCart} size={16} className="text-primary-foreground" />
            <Text className="text-xs font-bold text-primary-foreground">{t('suppliers.newPurchase')}</Text>
          </View>
        </Button>

        <Button
          variant="outline"
          className="flex-1 h-12 rounded-2xl border-border"
          onPress={() => setShowPayment(true)}
        >
          <View className="flex-row items-center justify-center gap-2">
            <Icon as={Wallet} size={16} className="text-foreground" />
            <Text className="text-xs font-bold text-foreground">{t('suppliers.recordPayment')}</Text>
          </View>
        </Button>
      </View>

      {/* Statement Link Card */}
      <Pressable
        onPress={() => router.push(`/more/suppliers/${supplier.id}/statement`)}
        className="mb-6 rounded-3xl border border-border bg-card p-4 shadow-sm active:scale-98"
      >
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-3 flex-1 pr-2">
            <View className="h-9 w-9 rounded-xl bg-primary/10 items-center justify-center">
              <Icon as={FileText} size={18} className="text-primary" />
            </View>
            <View className="flex-1">
              <Text className="font-bold text-sm text-foreground" numberOfLines={1}>{t('suppliers.accountStatement')}</Text>
              <Text className="text-xs text-muted-foreground" numberOfLines={1}>{t('suppliers.accountStatementSub')}</Text>
            </View>
          </View>
          <Icon as={ChevronRight} size={18} className="text-primary" />
        </View>
      </Pressable>

      {/* Purchase History */}
      <View className="flex-row items-center justify-between mb-2 px-1">
        <Text className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          {t('suppliers.stockPurchaseOrders')}
        </Text>
        <Text className="text-xs font-medium text-muted-foreground">{t('suppliers.recordsCount', { count: purchases?.length ?? 0 })}</Text>
      </View>
      <Card className="mb-6 rounded-3xl p-4 border border-border bg-card">
        {(purchases?.length ?? 0) === 0 && (
          <Text className="text-xs text-muted-foreground text-center py-4">{t('suppliers.noPurchasesYet')}</Text>
        )}
        {purchases?.map((p, idx) => (
          <Pressable
            key={p.id}
            onPress={() => router.navigate(`/(tabs)/more/purchases/${p.id}`)}
            className={
              idx < (purchases?.length ?? 0) - 1
                ? 'flex-row items-center justify-between py-2.5 border-b border-border'
                : 'flex-row items-center justify-between py-2.5'
            }
          >
            <View>
              <Text className="font-bold text-sm text-foreground">{p.purchaseNumber}</Text>
              <Text className="text-xs font-medium text-muted-foreground">{format(p.createdAt, 'dd MMM yyyy, h:mm a')}</Text>
            </View>
            <View className="items-end">
              <Text className="font-extrabold text-sm text-foreground mb-0.5">
                {formatMoney(p.total, symbol)}
              </Text>
              <Badge variant={p.status === 'received' ? 'success' : p.status === 'partial' ? 'warning' : 'danger'}>
                <Text className="text-[10px] font-bold capitalize">
                  {p.status === 'received' ? t('purchases.received') : p.status === 'pending' ? t('purchases.pending') : p.status}
                </Text>
              </Badge>
            </View>
          </Pressable>
        ))}
      </Card>

      {/* Payment History */}
      <View className="flex-row items-center justify-between mb-2 px-1">
        <Text className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          {t('suppliers.paymentSettlementsLog')}
        </Text>
        <Text className="text-xs font-medium text-muted-foreground">{t('suppliers.recordsCount', { count: paymentHistory?.length ?? 0 })}</Text>
      </View>
      <Card className="mb-8 rounded-3xl p-4 border border-border bg-card">
        {(paymentHistory?.length ?? 0) === 0 && (
          <Text className="text-xs text-muted-foreground text-center py-4">{t('suppliers.noPaymentsYet')}</Text>
        )}
        {paymentHistory?.map((p, idx) => (
          <View
            key={p.id}
            className={
              idx < (paymentHistory?.length ?? 0) - 1
                ? 'flex-row items-center justify-between py-2.5 border-b border-border'
                : 'flex-row items-center justify-between py-2.5'
            }
          >
            <View>
              <Text className="font-bold text-sm text-foreground capitalize">
                {p.method === 'cash' ? t('sales.cash') : p.method === 'card' ? t('sales.card') : p.method === 'transfer' ? t('purchases.transfer') : p.method}
              </Text>
              <Text className="text-xs font-medium text-muted-foreground">{format(p.date, 'dd MMM yyyy')}</Text>
            </View>
            <Text className="font-extrabold text-sm text-destructive">
              -{formatMoney(p.amount, symbol)}
            </Text>
          </View>
        ))}
      </Card>

      {/* Record Payment Modal */}
      <RecordPaymentModal
        visible={showPayment}
        onClose={() => setShowPayment(false)}
        currencySymbol={symbol}
        onSubmit={async (amount, method, note) => {
          await recordPayment.mutateAsync({ supplierId: supplier.id, amount, method, note });
          setShowPayment(false);
        }}
        submitting={recordPayment.isPending}
      />
    </ScrollScreen>
  );
}
