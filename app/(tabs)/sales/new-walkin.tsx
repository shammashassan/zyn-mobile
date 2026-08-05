import * as React from 'react';
import { useState, useEffect, useRef, useCallback } from 'react';
import { View, Pressable, KeyboardAvoidingView, Platform } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { X, ChevronLeft, Printer, CheckCircle2, AlertCircle } from 'lucide-react-native';
import { Screen, ScrollScreen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { ProductPicker } from '@/components/pos/product-picker';
import { CartLine } from '@/components/pos/cart-line';
import { getPosCartSummary } from '@/components/pos/pos-cart-summary';
import { useCartStore } from '@/stores/cartStore';
import { useCreateSale, useSale } from '@/hooks/useSales';
import { useSettings } from '@/hooks/useSettings';
import { usePrinterConnected, usePrintSaleReceipt } from '@/hooks/usePrinting';
import { formatMoney } from '@/lib/currency';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/lib/i18n';
import { PageHeader } from '@/components/shared/page-header';

type Step = 'cart' | 'checkout' | 'complete';
type PaymentMethod = 'cash' | 'card' | 'transfer';

export default function NewWalkinSale() {
  const { t } = useTranslation();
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
  const cartSummary = getPosCartSummary({ itemCount: items.length, total, currencySymbol: symbol });

  const paymentMethodLabels: Record<PaymentMethod, string> = {
    cash: t('sales.cash'),
    card: t('sales.card'),
    transfer: t('sales.transfer'),
  };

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
      return () => {
        if (step === 'complete') {
          startNewSale();
        }
      };
    }, [step, startNewSale])
  );

  // Auto-print the moment a printer is connected and the sale has loaded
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
          <Icon as={CheckCircle2} size={64} className="text-primary" />
          <Text className="text-2xl font-bold mt-4 text-foreground">{t('sales.saleRecorded')}</Text>
          <Text className="text-muted-foreground mt-1">{completedSale?.saleNumber}</Text>
          <Text className="text-3xl font-bold mt-4 text-foreground">{formatMoney(completedSale?.total ?? 0, symbol)}</Text>
          {(completedSale?.changeAmount ?? 0) > 0 && (
            <Text className="text-muted-foreground mt-1">
              {t('sales.change')}: {formatMoney(completedSale?.changeAmount ?? 0, symbol)}
            </Text>
          )}

          <View className="flex-row items-center gap-2 mt-6 rounded-full bg-muted px-4 py-2">
            {printerConnected ? (
              printReceipt.isError ? (
                <Pressable
                  onPress={() => completedSale && printReceipt.mutate(completedSale)}
                  className="flex-row items-center gap-2 active:opacity-75"
                >
                  <Icon as={AlertCircle} size={16} className="text-destructive" />
                  <Text className="text-sm font-semibold text-destructive">
                    {t('sales.printerOfflineRetry')}
                  </Text>
                </Pressable>
              ) : (
                <>
                  <Icon as={Printer} size={16} className={printReceipt.isPending ? 'text-muted-foreground' : 'text-primary'} />
                  <Text className={cn('text-sm', printReceipt.isPending ? 'text-muted-foreground' : 'text-primary font-medium')}>
                    {printReceipt.isPending ? t('sales.printingReceipt') : t('sales.receiptPrinted')}
                  </Text>
                </>
              )
            ) : (
              <Pressable
                onPress={() => router.push('/settings/printer')}
                className="flex-row items-center gap-2"
              >
                <Icon as={AlertCircle} size={16} className="text-muted-foreground" />
                <Text className="text-muted-foreground text-sm">{t('sales.noPrinterSetup')}</Text>
              </Pressable>
            )}
          </View>

          <View className="flex-row gap-3 mt-10 w-full">
            <Button variant="outline" className="flex-1 rounded-2xl h-12" onPress={handleDone}>
              <Text className="font-semibold text-foreground">{t('common.done')}</Text>
            </Button>
            <Button className="flex-1 rounded-2xl h-12 bg-primary" onPress={startNewSale}>
              <Text className="font-semibold text-primary-foreground">{t('sales.newSaleBtn')}</Text>
            </Button>
          </View>
        </View>
      </Screen>
    );
  }

  if (step === 'checkout') {
    return (
      <Screen>
        <PageHeader
          title={t('pos.checkout')}
          subtitle={t('sales.checkoutSubtitle')}
          showBack
          onBack={() => setStep('cart')}
          className="px-4 pb-3 border-b border-border"
        />

        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0} className="flex-1">
          <View className="flex-1 px-6 pt-4">
            <Text className="text-muted-foreground text-center">{t('common.total')}</Text>
            <Text className="text-4xl font-bold text-center mb-8 text-foreground">{formatMoney(total, symbol)}</Text>

            <Text className="text-sm font-medium mb-2 text-foreground">{t('sales.paymentMethod')}</Text>
            <View className="flex-row gap-2 mb-6">
              {(['cash', 'card', 'transfer'] as PaymentMethod[]).map((m) => (
                <Pressable
                  key={m}
                  onPress={() => setPaymentMethod(m)}
                  className={cn( 'flex-1 items-center justify-center rounded-xl border py-3 px-1 capitalize active:opacity-90', paymentMethod === m ? 'border-primary bg-primary' : 'border-border bg-card', )}
                >
                  <Text className={cn('text-center text-sm font-semibold', paymentMethod === m ? 'text-primary-foreground font-bold' : 'text-muted-foreground')}>
                    {paymentMethodLabels[m]}
                  </Text>
                </Pressable>
              ))}
            </View>

            {paymentMethod === 'cash' && (
              <>
                <Text className="text-sm font-medium mb-2 text-foreground">{t('sales.amountReceived')}</Text>
                <Input
                  placeholder={`${symbol} 0`}
                  value={amountReceived}
                  onChangeText={setAmountReceived}
                  keyboardType="decimal-pad"
                  className="text-xl h-14 mb-3 rounded-xl border border-border"
                />
                <View className="flex-row justify-between">
                  <Text className="text-muted-foreground">{t('sales.change')}</Text>
                  <Text className="font-semibold text-foreground">{formatMoney(change, symbol)}</Text>
                </View>
              </>
            )}
          </View>

          <View className="px-6 pb-6">
            <Button
              onPress={completeSale}
              loading={createSale.isPending}
              disabled={paymentMethod === 'cash' && received < total}
              className="h-12 rounded-2xl bg-primary"
            >
              <Text className="font-bold text-primary-foreground">{t('sales.completeSale')}</Text>
            </Button>
          </View>
        </KeyboardAvoidingView>
      </Screen>
    );
  }

  return (
    <Screen>
      <PageHeader
        title={t('sales.quickSalePOS')}
        subtitle={t('sales.quickSaleSubtitle')}
        showBack
        onBack={() => {
          clear();
          router.replace('/(tabs)/sales');
        }}
        className="px-4 pb-3 border-b border-border"
      />

      <ScrollScreen contentContainerClassName="px-4 pb-36">
        <ProductPicker currencySymbol={symbol} />

        {items.length > 0 && (
          <View className="mt-6">
            <Text className="text-lg font-semibold mb-1 text-foreground">{t('sales.cartItemsCount', { count: items.length })}</Text>
            {items.map((item) => (
              <CartLine key={item.productId} item={item} currencySymbol={symbol} />
            ))}
          </View>
        )}
      </ScrollScreen>

      {items.length > 0 && (
        <View className="absolute bottom-0 left-0 right-0 border-t border-border bg-card px-4 pb-6 pt-3 shadow-lg">
          <View className="flex-row items-center justify-between mb-3">
            <View>
              <Text className="font-bold text-foreground">{t('sales.viewCart')}</Text>
              <Text className="text-xs text-muted-foreground">{cartSummary.itemLabel}</Text>
            </View>
            <Text className="text-2xl font-bold text-foreground">{cartSummary.totalLabel}</Text>
          </View>
          <Button onPress={() => setStep('checkout')} className="h-12 rounded-2xl bg-primary">
            <Text className="text-base font-bold text-primary-foreground">{t('sales.checkoutBtn')}</Text>
          </Button>
        </View>
      )}
    </Screen>
  );
}
