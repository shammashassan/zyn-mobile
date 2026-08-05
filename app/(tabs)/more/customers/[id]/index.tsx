import * as React from 'react';
import { useState } from 'react';
import { View, Pressable } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import {
  ChevronLeft,
  Receipt,
  Wallet,
  FileText,
  Phone,
  Mail,
  MapPin,
  ShoppingBag,
  Clock,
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
  useCustomer,
  useCustomerSales,
  useCustomerPayments,
  useCustomerStats,
  useRecordCustomerPayment,
} from '@/hooks/useCustomers';
import { useSettings } from '@/hooks/useSettings';
import { useTranslation } from '@/lib/i18n';
import { formatCustomerBalanceBadgeText } from '@/components/customers/customer-summary';
import { formatMoney } from '@/lib/currency';
import { format } from 'date-fns';
import { PageHeader } from '@/components/shared/page-header';
import { cn } from '@/lib/utils';

export default function CustomerProfile() {
  const { t } = useTranslation();
  const { id, returnTo } = useLocalSearchParams<{ id: string; returnTo?: string }>();
  const { data: customer } = useCustomer(id);
  const { data: sales } = useCustomerSales(id);
  const { data: paymentHistory } = useCustomerPayments(id);
  const { data: stats } = useCustomerStats(id);
  const { data: settings } = useSettings();
  const symbol = settings?.currency_symbol ?? '₹';
  const recordPayment = useRecordCustomerPayment();
  const [showPayment, setShowPayment] = useState(false);

  if (!customer) {
    return (
      <ScrollScreen>
        <Text className="text-muted-foreground text-center mt-10">{t('customers.loadingProfile')}</Text>
      </ScrollScreen>
    );
  }

  const initials = customer.name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const isOwed = customer.balance < 0;
  const hasCredit = customer.balance > 0;

  return (
    <ScrollScreen contentContainerClassName="px-4 pt-2 pb-8">
      <PageHeader
        title={customer.name}
        subtitle={`${customer.phone || t('customers.clientProfile')} · ${t('customers.ledgerAndSales')}`}
        showBack
        actionIcon={Pencil}
        actionVariant="outline"
        actionLabel={t('customers.editCustomer')}
        onAction={() => router.push(`/more/customers/${customer.id}/edit` as any)}
        onBack={() => router.navigate('/(tabs)/more/customers')}
        className="px-0 pb-3"
      />

      {/* Customer Hero Card */}
      <View className="items-center my-4 rounded-3xl border border-border bg-card p-5 shadow-sm">
        <View className="h-16 w-16 rounded-2xl bg-primary/10 items-center justify-center mb-3">
          <Text className="text-2xl font-extrabold text-primary">{initials}</Text>
        </View>

        <Text className="text-xl font-extrabold text-foreground text-center mb-1">
          {customer.name}
        </Text>

        <View
          className={cn( 'rounded-full px-3 py-1 mb-3', isOwed ? 'bg-warning/10' : hasCredit ? 'bg-primary/10' : 'bg-muted' )}
        >
          <Text
            className={cn( 'text-xs font-bold', isOwed ? 'text-warning' : hasCredit ? 'text-primary' : 'text-muted-foreground' )}
          >
            {formatCustomerBalanceBadgeText(customer.balance, symbol, t)}
          </Text>
        </View>

        <View className="items-center gap-1.5 pt-2 border-t border-border w-full">
          {customer.phone && (
            <View className="flex-row items-center gap-1.5">
              <Icon as={Phone} size={14} className="text-muted-foreground" />
              <Text className="text-xs font-medium text-muted-foreground">{customer.phone}</Text>
            </View>
          )}
          {customer.email && (
            <View className="flex-row items-center gap-1.5">
              <Icon as={Mail} size={14} className="text-muted-foreground" />
              <Text className="text-xs font-medium text-muted-foreground">{customer.email}</Text>
            </View>
          )}
          {customer.address && (
            <View className="flex-row items-center gap-1.5">
              <Icon as={MapPin} size={14} className="text-muted-foreground" />
              <Text className="text-xs font-medium text-muted-foreground" numberOfLines={1}>
                {customer.address}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Financial Statistics Cards */}
      <View className="flex-row gap-3 mb-4">
        <Card className="flex-1 rounded-3xl p-4 border border-border bg-card">
          <View className="flex-row items-center gap-1.5 mb-1">
            <Icon as={ShoppingBag} size={14} className="text-primary" />
            <Text className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex-1" numberOfLines={1}>{t('customers.totalSales')}</Text>
          </View>
          <Text className="text-lg font-extrabold text-foreground">
            {formatMoney(stats?.totalPurchases ?? 0, symbol)}
          </Text>
          <Text className="text-xs font-medium text-muted-foreground">
            {t('customers.ordersIssued', { count: stats?.orderCount ?? 0 })}
          </Text>
        </Card>

        <Card className="flex-1 rounded-3xl p-4 border border-border bg-card">
          <View className="flex-row items-center gap-1.5 mb-1">
            <Icon as={Clock} size={14} className="text-muted-foreground" />
            <Text className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex-1" numberOfLines={1}>{t('customers.lastActivity')}</Text>
          </View>
          <Text className="text-lg font-extrabold text-foreground">
            {stats?.lastPurchase ? format(stats.lastPurchase, 'dd MMM yyyy') : t('customers.noOrders')}
          </Text>
          <Text className="text-xs font-medium text-muted-foreground">{t('customers.latestTransaction')}</Text>
        </Card>
      </View>

      {/* Quick Action Buttons */}
      <View className="flex-row gap-3 mb-4">
        <Button
          className="flex-1 min-h-[48px] py-2 rounded-2xl bg-primary"
          onPress={() => router.navigate({ pathname: '/(tabs)/sales/new-b2b', params: { customerId: customer.id } })}
        >
          <View className="flex-row items-center justify-center gap-2">
            <Icon as={Receipt} size={16} className="text-primary-foreground" />
            <Text className="text-xs font-bold text-center text-primary-foreground flex-shrink" numberOfLines={2}>{t('customers.newB2bSale')}</Text>
          </View>
        </Button>

        <Button
          variant="outline"
          className="flex-1 min-h-[48px] py-2 rounded-2xl border-border"
          onPress={() => setShowPayment(true)}
        >
          <View className="flex-row items-center justify-center gap-2">
            <Icon as={Wallet} size={16} className="text-foreground" />
            <Text className="text-xs font-bold text-center text-foreground flex-shrink" numberOfLines={2}>{t('customers.recordPayment')}</Text>
          </View>
        </Button>
      </View>

      {/* Statement Link Card */}
      <Pressable
        onPress={() => router.push(`/more/customers/${customer.id}/statement`)}
        className="mb-6 rounded-3xl border border-border bg-card p-4 shadow-sm active:scale-98"
      >
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-3">
            <View className="h-9 w-9 rounded-xl bg-primary/10 items-center justify-center">
              <Icon as={FileText} size={18} className="text-primary" />
            </View>
            <View>
              <Text className="font-bold text-sm text-foreground">{t('customers.customerAccountStatement')}</Text>
              <Text className="text-xs text-muted-foreground">{t('customers.viewStatementSub')}</Text>
            </View>
          </View>
          <Icon as={ChevronRight} size={18} className="text-primary" />
        </View>
      </Pressable>

      {/* Purchase History */}
      <Text className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 px-1">
        {t('customers.purchaseAndInvoiceHistory')}
      </Text>
      <Card className="mb-6 rounded-3xl p-4 border border-border bg-card">
        {(sales?.length ?? 0) === 0 && (
          <Text className="text-xs text-muted-foreground text-center py-4">{t('customers.noPurchasesYet')}</Text>
        )}
        {sales?.map((s, idx) => (
          <Pressable
            key={s.id}
            onPress={() => router.navigate(`/(tabs)/sales/${s.id}`)}
            className={
              idx < (sales?.length ?? 0) - 1
                ? 'flex-row items-center justify-between py-2.5 border-b border-border'
                : 'flex-row items-center justify-between py-2.5'
            }
          >
            <View className="flex-1 pr-1">
              <View className="flex-row justify-between items-start mb-1 gap-2">
                <Text className="font-bold text-sm text-foreground flex-1">{s.saleNumber}</Text>
                <Text className="font-extrabold text-sm text-foreground shrink-0">
                  {formatMoney(s.total, symbol)}
                </Text>
              </View>
              <View className="flex-row justify-between items-center gap-2">
                <Text className="text-xs font-medium text-muted-foreground flex-1">{format(s.createdAt, 'dd MMM yyyy, h:mm a')}</Text>
                <Badge variant={s.status === 'completed' ? 'success' : s.status === 'credit' ? 'warning' : 'danger'} className="shrink-0">
                  <Text className="text-[10px] font-bold capitalize">
                    {s.status === 'completed' ? t('general.success') : s.status === 'credit' ? t('sales.credit') : s.status}
                  </Text>
                </Badge>
              </View>
            </View>
          </Pressable>
        ))}
      </Card>

      {/* Payment History */}
      <Text className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 px-1">
        {t('customers.paymentSettlementLog')}
      </Text>
      <Card className="mb-8 rounded-3xl p-4 border border-border bg-card">
        {(paymentHistory?.length ?? 0) === 0 && (
          <Text className="text-xs text-muted-foreground text-center py-4">{t('customers.noPaymentsYet')}</Text>
        )}
        {paymentHistory?.map((p, idx) => {
          const methodText =
            p.method === 'cash'
              ? t('sales.cash')
              : p.method === 'card'
                ? t('sales.card')
                : p.method === 'transfer'
                  ? t('purchases.transfer')
                  : p.method;
          return (
            <View
              key={p.id}
              className={
                idx < (paymentHistory?.length ?? 0) - 1
                  ? 'flex-row items-center justify-between py-2.5 border-b border-border'
                  : 'flex-row items-center justify-between py-2.5'
              }
            >
              <View>
                <Text className="font-bold text-sm text-foreground capitalize">{methodText}</Text>
                <Text className="text-xs font-medium text-muted-foreground">{format(p.date, 'dd MMM yyyy')}</Text>
              </View>
              <Text className="font-extrabold text-sm text-primary">
                +{formatMoney(p.amount, symbol)}
              </Text>
            </View>
          );
        })}
      </Card>

      {/* Record Payment Modal */}
      <RecordPaymentModal
        visible={showPayment}
        onClose={() => setShowPayment(false)}
        currencySymbol={symbol}
        onSubmit={async (amount, method, note) => {
          await recordPayment.mutateAsync({ customerId: customer.id, amount, method, note });
          setShowPayment(false);
        }}
        submitting={recordPayment.isPending}
      />
    </ScrollScreen>
  );
}
