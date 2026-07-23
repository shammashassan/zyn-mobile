import * as React from 'react';
import { useState, useEffect, useRef, useCallback } from 'react';
import { View, Pressable, KeyboardAvoidingView, Platform } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useColorScheme } from 'nativewind';
import { X, ChevronLeft, Printer, CheckCircle2, AlertCircle } from 'lucide-react-native';
import { Screen, ScrollScreen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';

import { Input } from '@/components/ui/input';
import { ProductPicker } from '@/components/pos/product-picker';
import { CartLine } from '@/components/pos/cart-line';
import { useCartStore } from '@/stores/cartStore';
import { useCreateSale, useSale } from '@/hooks/useSales';
import { useSettings } from '@/hooks/useSettings';
import { usePrinterConnected, usePrintSaleReceipt } from '@/hooks/usePrinting';
import { formatMoney } from '@/lib/currency';
import { cn } from '@/lib/utils';

type Step = 'cart' | 'checkout' | 'complete';
type PaymentMethod = 'cash' | 'card' | 'transfer';

export default function NewWalkinSale() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const [step, setStep] = useState<Step>('cart');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [amountReceived, setAmountReceived] = useState('');
  const [completedSaleId, setCompletedSaleId] = useState<string | null>(null);
  const autoPrintAttempted = useRef(false);

  const { items, subtotal, clear } = useCartStore();
  const { data: settings } = useSettings();
  const symbol = settings?.currency_symbol ?? '₹';
  const createSale = useCreateSale();
  const { data: completedSale } = useSale(completedSaleId ?? undefined);
  const { data: printerConnected } = usePrinterConnected();
  const printReceipt = usePrintSaleReceipt();

  const total = subtotal();
  const received = parseFloat(amountReceived) || 0;
  const change = Math.max(0, received - total);

  const startNewSale = useCallback(() => {
    setAmountReceived('');
    setPaymentMethod('cash');
    setCompletedSaleId(null);
    autoPrintAttempted.current = false;
    clear();
    setStep('cart');
  }, [clear]);

  useFocusEffect(
    useCallback(() => {
      if (step === 'complete') {
        startNewSale();
      }
    }, [step, startNewSale])
  );

  // Auto-print the moment a printer is connected and the sale has loaded —
  // no extra tap needed, per PRD §9.4.
  useEffect(() => {
    if (!completedSale || !printerConnected || autoPrintAttempted.current) return;
    autoPrintAttempted.current = true;
    printReceipt.mutate(completedSale);
  }, [completedSale, printerConnected, printReceipt]);

  async function completeSale() {
    const sale = await createSale.mutateAsync({
      type: 'walkin',
      items: items.map((i) => ({
        productId: i.productId,
        productName: i.productName,
        unit: i.unit,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
        costPrice: i.costPrice,
      })),
      paymentMethod,
      amountPaid: paymentMethod === 'cash' ? received : total,
    });
    clear();
    autoPrintAttempted.current = false;
    setCompletedSaleId(sale.id);
    setStep('complete');
  }

  function handleDone() {
    startNewSale();
    router.replace('/(tabs)/sales');
  }

  if (step === 'complete') {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center px-6">
          <CheckCircle2 size={64} color="#16a34a" />
          <Text className="text-2xl font-bold mt-4">Sale Recorded</Text>
          <Text className="text-neutral-500 dark:text-neutral-400 mt-1">{completedSale?.saleNumber}</Text>
          <Text className="text-3xl font-bold mt-4">{formatMoney(completedSale?.total ?? 0, symbol)}</Text>
          {(completedSale?.changeAmount ?? 0) > 0 && (
            <Text className="text-neutral-500 dark:text-neutral-400 mt-1">
              Change: {formatMoney(completedSale?.changeAmount ?? 0, symbol)}
            </Text>
          )}

          <View className="flex-row items-center gap-2 mt-6 rounded-full bg-neutral-100 dark:bg-neutral-800 px-4 py-2">
            {printerConnected ? (
              <>
                <Printer size={16} color={printReceipt.isPending ? '#64748b' : '#16a34a'} />
                <Text className={cn('text-sm', printReceipt.isPending ? 'text-neutral-500 dark:text-neutral-400' : 'text-success')}>
                  {printReceipt.isPending
                    ? 'Printing receipt…'
                    : printReceipt.isError
                      ? 'Print failed — check printer'
                      : 'Receipt printed'}
                </Text>
              </>
            ) : (
              <Pressable
                onPress={() => router.push('/settings/printer')}
                className="flex-row items-center gap-2"
              >
                <AlertCircle size={16} color="#64748b" />
                <Text className="text-neutral-500 dark:text-neutral-400 text-sm">No printer — tap to set up</Text>
              </Pressable>
            )}
          </View>

          <View className="flex-row gap-3 mt-10 w-full">
            <Button variant="outline" className="flex-1" onPress={handleDone}>
              <Text>Done</Text>
            </Button>
            <Button className="flex-1" onPress={startNewSale}>
              <Text>+ New Sale</Text>
            </Button>
          </View>
        </View>
      </Screen>
    );
  }

  if (step === 'checkout') {
    return (
      <Screen>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0} className="flex-1">
          <View className="flex-row items-center px-4 pt-2 pb-2">
            <Pressable onPress={() => setStep('cart')} className="p-2 -ml-2">
              <ChevronLeft size={22} color={isDark ? '#f8fafc' : '#0f172a'} />
            </Pressable>
            <Text className="text-lg font-semibold ml-1">Checkout</Text>
          </View>

          <View className="flex-1 px-6 pt-4">
            <Text className="text-neutral-500 dark:text-neutral-400 text-center">TOTAL</Text>
            <Text className="text-4xl font-bold text-center mb-8">{formatMoney(total, symbol)}</Text>

            <Text className="text-sm font-medium mb-2 text-neutral-700 dark:text-neutral-300">Payment</Text>
            <View className="flex-row gap-2 mb-6">
              {(['cash', 'card', 'transfer'] as PaymentMethod[]).map((m) => (
                <Pressable
                  key={m}
                  onPress={() => setPaymentMethod(m)}
                  className={cn(
                    'flex-1 items-center rounded-btn border py-3 capitalize',
                    paymentMethod === m
                      ? 'border-primary bg-primary'
                      : 'border-border dark:border-border-dark bg-white dark:bg-surface-dark',
                  )}
                >
                  <Text className={paymentMethod === m ? 'text-white font-semibold' : 'text-neutral-700 dark:text-neutral-300'}>{m}</Text>
                </Pressable>
              ))}
            </View>

            {paymentMethod === 'cash' && (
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
          </View>

          <View className="px-6 pb-6">
            <Button
              onPress={completeSale}
              loading={createSale.isPending}
              disabled={paymentMethod === 'cash' && received < total}
            >
              <Text>Complete Sale</Text>
            </Button>
          </View>
        </KeyboardAvoidingView>
      </Screen>
    );
  }

  return (
    <Screen>
      <View className="flex-row items-center justify-between px-4 pt-2 pb-2">
        <Text className="text-lg font-semibold">New Walk-in Sale</Text>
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
