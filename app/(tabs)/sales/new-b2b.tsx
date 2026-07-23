import * as React from 'react';
import { useState, useEffect, useCallback } from 'react';
import { View, Pressable, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { router, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { useColorScheme } from 'nativewind';
import { X, ChevronLeft, CheckCircle2, Search } from 'lucide-react-native';
import { Screen, ScrollScreen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';

import { Input } from '@/components/ui/input';
import { ProductPicker } from '@/components/pos/product-picker';
import { CartLine } from '@/components/pos/cart-line';
import { PrintActionSheet } from '@/components/shared/print-action-sheet';
import { useCartStore } from '@/stores/cartStore';
import { useCreateSale, useSale } from '@/hooks/useSales';
import { useCustomers, useCustomer } from '@/hooks/useCustomers';
import { useSettings } from '@/hooks/useSettings';
import { usePrintSaleReceipt, useShareSalePDF } from '@/hooks/usePrinting';
import { formatMoney } from '@/lib/currency';
import { cn } from '@/lib/utils';

type Step = 'cart' | 'checkout' | 'complete';
type PaymentMethod = 'cash' | 'card' | 'transfer' | 'credit';

export default function NewB2BSale() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { customerId: presetCustomerId } = useLocalSearchParams<{ customerId?: string }>();
  const [step, setStep] = useState<Step>('cart');
  const [customerSearch, setCustomerSearch] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [amountReceived, setAmountReceived] = useState('');
  const [completedSaleId, setCompletedSaleId] = useState<string | null>(null);
  const [showPrintSheet, setShowPrintSheet] = useState(false);

  const { items, subtotal, customerId, customerName, setCustomer, clear } = useCartStore();
  const { data: presetCustomer } = useCustomer(presetCustomerId);
  const { data: settings } = useSettings();
  const symbol = settings?.currency_symbol ?? '₹';
  const createSale = useCreateSale();
  const { data: customers } = useCustomers({ search: customerSearch });
  const { data: completedSale } = useSale(completedSaleId ?? undefined);
  const printReceipt = usePrintSaleReceipt();
  const sharePdf = useShareSalePDF();

  const startNewB2BSale = useCallback(() => {
    setAmountReceived('');
    setPaymentMethod('cash');
    setCompletedSaleId(null);
    setCustomerSearch('');
    clear();
    setStep('cart');
  }, [clear]);

  useFocusEffect(
    useCallback(() => {
      if (step === 'complete') {
        startNewB2BSale();
      }
    }, [step, startNewB2BSale])
  );

  useEffect(() => {
    if (presetCustomer && !customerId) {
      setCustomer(presetCustomer.id, presetCustomer.name);
    }
  }, [presetCustomer, customerId, setCustomer]);

  const total = subtotal();
  const received = parseFloat(amountReceived) || 0;
  const change = paymentMethod === 'credit' ? 0 : Math.max(0, received - total);
  const selectedCustomer = customers?.find((c) => c.id === customerId);

  async function completeSale() {
    const sale = await createSale.mutateAsync({
      type: 'b2b',
      customerId,
      customerName,
      items: items.map((i) => ({
        productId: i.productId,
        productName: i.productName,
        unit: i.unit,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
        costPrice: i.costPrice,
      })),
      paymentMethod,
      amountPaid: paymentMethod === 'credit' ? 0 : received,
    });
    clear();
    setCompletedSaleId(sale.id);
    setStep('complete');
    setShowPrintSheet(true);
  }

  function handleDone() {
    startNewB2BSale();
    router.replace('/(tabs)/sales');
  }

  if (step === 'complete') {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center px-6">
          <CheckCircle2 size={64} color="#16a34a" />
          <Text className="text-2xl font-bold mt-4">Invoice Saved</Text>
          <Text className="text-neutral-500 dark:text-neutral-400 mt-1">{completedSale?.saleNumber}</Text>
          <Text className="text-3xl font-bold mt-4">{formatMoney(completedSale?.total ?? 0, symbol)}</Text>

          <View className="flex-row gap-3 mt-10 w-full">
            <Button variant="outline" className="flex-1" onPress={handleDone}>
              <Text>Done</Text>
            </Button>
            <Button className="flex-1" onPress={() => setShowPrintSheet(true)}>
              <Text>Print / Share</Text>
            </Button>
          </View>
        </View>

        {completedSale && (
          <PrintActionSheet
            visible={showPrintSheet}
            onClose={() => setShowPrintSheet(false)}
            printing={printReceipt.isPending}
            sharingPdf={sharePdf.isPending}
            onPrintThermal={async () => {
              await printReceipt.mutateAsync(completedSale);
              setShowPrintSheet(false);
            }}
            onSharePDF={async () => {
              await sharePdf.mutateAsync(completedSale);
              setShowPrintSheet(false);
            }}
          />
        )}
      </Screen>
    );
  }

  if (step === 'checkout') {
    return (
      <Screen>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
          <View className="flex-row items-center px-4 pt-2 pb-2">
            <Pressable onPress={() => setStep('cart')} className="p-2 -ml-2">
              <ChevronLeft size={22} color={isDark ? '#f8fafc' : '#0f172a'} />
            </Pressable>
            <Text className="text-lg font-semibold ml-1">Checkout</Text>
          </View>

          <ScrollView className="flex-1 px-6 pt-4" keyboardShouldPersistTaps="handled">
            {selectedCustomer && (
              <View className="mb-4 rounded-card bg-primary-light px-4 py-3">
                <Text className="font-medium">{selectedCustomer.name}</Text>
                {selectedCustomer.balance !== 0 && (
                  <Text className="text-xs text-neutral-500 mt-0.5">
                    {selectedCustomer.balance < 0
                      ? `Owes ${formatMoney(Math.abs(selectedCustomer.balance), symbol)}`
                      : `${formatMoney(selectedCustomer.balance, symbol)} credit`}
                  </Text>
                )}
              </View>
            )}

            <Text className="text-neutral-500 text-center">TOTAL</Text>
            <Text className="text-4xl font-bold text-center mb-8">{formatMoney(total, symbol)}</Text>

            <Text className="text-sm font-medium mb-2 text-neutral-700">Payment</Text>
            <View className="flex-row gap-2 mb-6">
              {(['cash', 'card', 'transfer', 'credit'] as PaymentMethod[]).map((m) => (
                <Pressable
                  key={m}
                  onPress={() => setPaymentMethod(m)}
                  className={cn(
                    'flex-1 items-center rounded-btn border py-3 capitalize',
                    paymentMethod === m
                      ? 'border-primary bg-primary-light'
                      : 'border-border dark:border-border-dark',
                  )}
                >
                  <Text className={cn('text-xs', paymentMethod === m && 'text-primary font-semibold')}>{m}</Text>
                </Pressable>
              ))}
            </View>

            {paymentMethod === 'credit' ? (
              <View className="rounded-card bg-warning/10 px-4 py-3 mb-4">
                <Text className="text-warning font-medium">
                  Customer owes {formatMoney(total, symbol)} (added to balance)
                </Text>
              </View>
            ) : (
              <>
                <Text className="text-sm font-medium mb-2 text-neutral-700 dark:text-neutral-300">Amount Received</Text>
                <Input
                  placeholder={`${symbol} 0`}
                  value={amountReceived}
                  onChangeText={setAmountReceived}
                  keyboardType="decimal-pad"
                  className="text-xl h-14 mb-3"
                />
                <View className="flex-row justify-between">
                  <Text className="text-neutral-500 dark:text-neutral-400">Change</Text>
                  <Text className="font-semibold">{formatMoney(change, symbol)}</Text>
                </View>
              </>
            )}
          </ScrollView>

          <View className="px-6 pb-6">
            <Button
              onPress={completeSale}
              loading={createSale.isPending}
              disabled={paymentMethod !== 'credit' && received < total}
            >
              <Text>Save Invoice</Text>
            </Button>
          </View>
        </KeyboardAvoidingView>
      </Screen>
    );
  }

  return (
    <Screen>
      <View className="flex-row items-center justify-between px-4 pt-2 pb-2">
        <Text className="text-lg font-semibold">New B2B Sale</Text>
        <Pressable
          onPress={() => {
            clear();
            router.replace('/(tabs)/sales');
          }}
          className="p-2"
        >
          <X size={20} color={isDark ? '#94a3b8' : '#64748b'} />
        </Pressable>
      </View>

      <ScrollScreen contentContainerClassName="px-4">
        <Text className="text-sm font-medium mb-2 text-neutral-700">Customer</Text>
        {customerId ? (
          <View className="flex-row items-center justify-between rounded-card border border-border dark:border-border-dark bg-white dark:bg-surface-dark px-4 py-3 mb-4">
            <Text className="font-medium">{customerName}</Text>
            <Pressable onPress={() => setCustomer(null, 'Walk-in')}>
              <Text className="text-primary text-sm">Change</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <View className="flex-row items-center rounded-input border border-border dark:border-border-dark bg-white dark:bg-surface-dark px-3 mb-2">
              <Search size={16} color="#64748b" />
              <Input
                placeholder="Search customer..."
                value={customerSearch}
                onChangeText={setCustomerSearch}
                className="border-0 bg-transparent flex-1 h-11"
              />
            </View>
            {(customers ?? []).slice(0, 5).map((c) => (
              <Pressable
                key={c.id}
                onPress={() => setCustomer(c.id, c.name)}
                className="py-2 border-b border-border dark:border-border-dark"
              >
                <Text>{c.name}</Text>
              </Pressable>
            ))}
            <Pressable
              onPress={() => router.push('/more/customers/new')}
              className="py-3 mb-2"
            >
              <Text className="text-primary font-medium">+ New Customer</Text>
            </Pressable>
          </>
        )}

        <ProductPicker currencySymbol={symbol} />

        {items.length > 0 && (
          <View className="mt-6">
            <Text className="text-lg font-semibold mb-1">Cart ({items.length} items)</Text>
            {items.map((item) => (
              <CartLine key={item.productId} item={item} currencySymbol={symbol} />
            ))}
          </View>
        )}
      </ScrollScreen>

      {items.length > 0 && (
        <View className="px-4 pb-4 pt-3 border-t border-border dark:border-border-dark bg-background dark:bg-background-dark">
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-lg font-semibold">Total</Text>
            <Text className="text-2xl font-bold">{formatMoney(subtotal(), symbol)}</Text>
          </View>
          <Button onPress={() => setStep('checkout')}>
            <Text>Checkout →</Text>
          </Button>
        </View>
      )}
    </Screen>
  );
}
