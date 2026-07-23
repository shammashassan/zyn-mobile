import * as React from 'react';
import { useState } from 'react';
import { View, Pressable } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useColorScheme } from 'nativewind';
import { ChevronLeft, Receipt, Wallet, FileText } from 'lucide-react-native';
import { ScrollScreen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CustomerBalanceBadge } from '@/components/shared/balance-badge';
import { RecordPaymentModal } from '@/components/shared/record-payment-modal';
import {
  useCustomer,
  useCustomerSales,
  useCustomerPayments,
  useCustomerStats,
  useRecordCustomerPayment,
} from '@/hooks/useCustomers';
import { useSettings } from '@/hooks/useSettings';
import { formatMoney } from '@/lib/currency';
import { format } from 'date-fns';

export default function CustomerProfile() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { id } = useLocalSearchParams<{ id: string }>();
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
        <Text className="text-neutral-500 dark:text-neutral-400 text-center mt-10">Loading…</Text>
      </ScrollScreen>
    );
  }

  const initials = customer.name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <ScrollScreen>
      <View className="flex-row items-center pt-2 pb-4">
        <Pressable onPress={() => router.back()} className="p-2 -ml-2">
          <ChevronLeft size={22} color={isDark ? '#f8fafc' : '#0f172a'} />
        </Pressable>
      </View>

      <View className="items-center mb-4">
        <View className="h-16 w-16 items-center justify-center rounded-full bg-primary-light mb-2">
          <Text className="text-primary text-xl font-bold">{initials}</Text>
        </View>
        <Text className="text-xl font-bold">{customer.name}</Text>
        {customer.phone && <Text className="text-neutral-500">{customer.phone}</Text>}
      </View>

      <Card className="mb-4 items-center">
        <Text className="text-neutral-500 text-sm mb-1">Balance</Text>
        <CustomerBalanceBadge balance={customer.balance} symbol={symbol} />
      </Card>

      <View className="flex-row gap-3 mb-4">
        <Card className="flex-1">
          <Text className="text-neutral-500 text-xs">Total Purchases</Text>
          <Text className="font-bold text-lg">{formatMoney(stats?.totalPurchases ?? 0, symbol)}</Text>
          <Text className="text-neutral-500 text-xs">{stats?.orderCount ?? 0} orders</Text>
        </Card>
        <Card className="flex-1">
          <Text className="text-neutral-500 text-xs">Last Purchase</Text>
          <Text className="font-bold text-lg">
            {stats?.lastPurchase ? format(stats.lastPurchase, 'dd MMM') : '—'}
          </Text>
        </Card>
      </View>

      <View className="flex-row gap-3 mb-6">
        <Button
          className="flex-1"
          onPress={() => router.push({ pathname: '/(tabs)/sales/new-b2b', params: { customerId: customer.id } })}
        >
          <View className="flex-row items-center gap-2">
            <Receipt size={16} color="#fff" />
            <Text>New B2B Sale</Text>
          </View>
        </Button>
        <Button variant="outline" className="flex-1" onPress={() => setShowPayment(true)}>
          <View className="flex-row items-center gap-2">
            <Wallet size={16} color={isDark ? '#f8fafc' : '#0f172a'} />
            <Text>Record Payment</Text>
          </View>
        </Button>
      </View>

      <Pressable onPress={() => router.push(`/more/customers/${customer.id}/statement`)} className="mb-6">
        <Card className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-3">
            <FileText size={18} color={isDark ? '#60a5fa' : '#2563eb'} />
            <Text className="font-medium">Customer Statement</Text>
          </View>
          <Text className="text-primary dark:text-blue-400 text-sm font-semibold">View →</Text>
        </Card>
      </Pressable>

      <Text className="text-lg font-semibold mb-3">Purchase History</Text>
      <Card className="mb-6">
        {(sales?.length ?? 0) === 0 && <Text className="text-neutral-500 dark:text-neutral-400">No purchases yet</Text>}
        {sales?.map((s, idx) => (
          <Pressable
            key={s.id}
            onPress={() => router.push(`/(tabs)/sales/${s.id}`)}
            className={
              idx < (sales?.length ?? 0) - 1
                ? 'flex-row items-center justify-between py-2.5 border-b border-border dark:border-border-dark'
                : 'flex-row items-center justify-between py-2.5'
            }
          >
            <View>
              <Text className="font-medium">{s.saleNumber}</Text>
              <Text className="text-xs text-neutral-500">{format(s.createdAt, 'dd MMM')}</Text>
            </View>
            <View className="items-end">
              <Text className="font-semibold">{formatMoney(s.total, symbol)}</Text>
              <Badge variant={s.status === 'completed' ? 'success' : s.status === 'credit' ? 'warning' : 'danger'}>
                <Text className="capitalize">{s.status}</Text>
              </Badge>
            </View>
          </Pressable>
        ))}
      </Card>

      <Text className="text-lg font-semibold mb-3">Payment History</Text>
      <Card className="mb-8">
        {(paymentHistory?.length ?? 0) === 0 && <Text className="text-neutral-500">No payments yet</Text>}
        {paymentHistory?.map((p, idx) => (
          <View
            key={p.id}
            className={
              idx < (paymentHistory?.length ?? 0) - 1
                ? 'flex-row items-center justify-between py-2.5 border-b border-border dark:border-border-dark'
                : 'flex-row items-center justify-between py-2.5'
            }
          >
            <View>
              <Text className="font-medium capitalize">{p.method}</Text>
              <Text className="text-xs text-neutral-500">{format(p.date, 'dd MMM')}</Text>
            </View>
            <Text className="font-semibold text-success">{formatMoney(p.amount, symbol)}</Text>
          </View>
        ))}
      </Card>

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
