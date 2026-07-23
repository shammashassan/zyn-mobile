import * as React from 'react';
import { useState } from 'react';
import { View, Pressable } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useColorScheme } from 'nativewind';
import { ChevronLeft, ShoppingCart, Wallet, FileText } from 'lucide-react-native';
import { ScrollScreen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { SupplierBalanceBadge } from '@/components/shared/balance-badge';
import { RecordPaymentModal } from '@/components/shared/record-payment-modal';
import {
  useSupplier,
  useSupplierPurchases,
  useSupplierPayments,
  useRecordSupplierPayment,
} from '@/hooks/useSuppliers';
import { useSettings } from '@/hooks/useSettings';
import { formatMoney } from '@/lib/currency';
import { format } from 'date-fns';

export default function SupplierProfile() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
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
        <Text className="text-neutral-500 dark:text-neutral-400 text-center mt-10">Loading…</Text>
      </ScrollScreen>
    );
  }

  return (
    <ScrollScreen>
      <View className="flex-row items-center pt-2 pb-4">
        <Pressable onPress={() => router.back()} className="p-2 -ml-2">
          <ChevronLeft size={22} color={isDark ? '#f8fafc' : '#0f172a'} />
        </Pressable>
      </View>

      <View className="mb-4">
        <Text className="text-xl font-bold">{supplier.name}</Text>
        {supplier.contactPerson && <Text className="text-neutral-500 dark:text-neutral-400">{supplier.contactPerson}</Text>}
        {supplier.phone && <Text className="text-neutral-500 dark:text-neutral-400">{supplier.phone}</Text>}
      </View>

      <Card className="mb-4 items-center">
        <Text className="text-neutral-500 dark:text-neutral-400 text-sm mb-1">Balance (what we owe)</Text>
        <SupplierBalanceBadge balance={supplier.balance} symbol={symbol} />
      </Card>

      <View className="flex-row gap-3 mb-6">
        <Button
          className="flex-1"
          onPress={() => router.push({ pathname: '/more/purchases/new', params: { supplierId: supplier.id } })}
        >
          <View className="flex-row items-center gap-2">
            <ShoppingCart size={16} color="#fff" />
            <Text>New Purchase</Text>
          </View>
        </Button>
        <Button variant="outline" className="flex-1" onPress={() => setShowPayment(true)}>
          <View className="flex-row items-center gap-2">
            <Wallet size={16} color={isDark ? '#f8fafc' : '#0f172a'} />
            <Text>Record Payment</Text>
          </View>
        </Button>
      </View>

      <Pressable onPress={() => router.push(`/more/suppliers/${supplier.id}/statement`)} className="mb-6">
        <Card className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-3">
            <FileText size={18} color={isDark ? '#60a5fa' : '#2563eb'} />
            <Text className="font-medium">Supplier Statement</Text>
          </View>
          <Text className="text-primary dark:text-blue-400 text-sm font-semibold">View →</Text>
        </Card>
      </Pressable>

      <Text className="text-lg font-semibold mb-3">Purchase History</Text>
      <Card className="mb-6">
        {(purchases?.length ?? 0) === 0 && <Text className="text-neutral-500 dark:text-neutral-400">No purchases yet</Text>}
        {purchases?.map((p, idx) => (
          <Pressable
            key={p.id}
            onPress={() => router.push(`/more/purchases/${p.id}`)}
            className={
              idx < (purchases?.length ?? 0) - 1
                ? 'flex-row items-center justify-between py-2.5 border-b border-border dark:border-border-dark'
                : 'flex-row items-center justify-between py-2.5'
            }
          >
            <View>
              <Text className="font-medium">{p.purchaseNumber}</Text>
              <Text className="text-xs text-neutral-500">{format(p.createdAt, 'dd MMM')}</Text>
            </View>
            <View className="items-end">
              <Text className="font-semibold">{formatMoney(p.total, symbol)}</Text>
              <Badge variant={p.status === 'received' ? 'success' : p.status === 'partial' ? 'warning' : 'danger'}>
                <Text className="capitalize">{p.status}</Text>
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
            <Text className="font-semibold text-danger">-{formatMoney(p.amount, symbol)}</Text>
          </View>
        ))}
      </Card>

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
