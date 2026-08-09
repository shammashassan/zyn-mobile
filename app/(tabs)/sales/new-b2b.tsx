import * as React from 'react';
import { useState, useRef, useCallback, useEffect } from 'react';
import QRCode from 'react-native-qrcode-svg';
import {
  View,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Image,
} from 'react-native';
import { router, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { useColorScheme } from 'nativewind';
import {
  X,
  ChevronLeft,
  CheckCircle2,
  Calendar,
  Building2,
  ArrowRight,
  ShieldCheck,
  Receipt,
  Phone,
} from 'lucide-react-native';
import { Screen, ScrollScreen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Icon } from '@/components/ui/icon';
import { Combobox } from '@/components/ui/combobox';
import { ProductPicker } from '@/components/pos/product-picker';
import { CartLine } from '@/components/pos/cart-line';
import { PrintActionSheet } from '@/components/shared/print-action-sheet';
import { useCartStore } from '@/stores/cartStore';
import { useCreateSale, useSale } from '@/hooks/useSales';
import { useCustomers, useCustomer } from '@/hooks/useCustomers';
import { useSettings } from '@/hooks/useSettings';
import { usePrinterConnected, usePrintSaleReceipt, useShareSalePDF } from '@/hooks/usePrinting';
import { formatMoney } from '@/lib/currency';
import { getEffectiveQrCodeUrl } from '@/lib/qr-generator';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import {
  calculateDueDate,
  formatCustomerBalanceStatus,
  formatB2BCheckoutSummary,
  validateB2BInvoice,
  PaymentTerms,
} from '@/components/pos/b2b-invoice-summary';

import { useTranslation } from '@/lib/i18n';

import { PageHeader } from '@/components/shared/page-header';

type Step = 'cart' | 'checkout' | 'complete';
type PaymentMethod = 'cash' | 'card' | 'transfer' | 'credit';

export default function NewB2BSale() {
  const { t } = useTranslation();
  const { customerId: presetCustomerId } = useLocalSearchParams<{ customerId?: string }>();
  const [step, setStep] = useState<Step>('cart');
  const [customerSearch, setCustomerSearch] = useState('');
  const [paymentTerms, setPaymentTerms] = useState<PaymentTerms>('net_30');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('credit');
  const [amountReceived, setAmountReceived] = useState('');
  const [completedSaleId, setCompletedSaleId] = useState<string | null>(null);
  const [showPrintSheet, setShowPrintSheet] = useState(false);
  const autoPrintAttempted = React.useRef(false);

  const { items, subtotal, customerId, customerName, setCustomer, clear } = useCartStore();
  const { data: presetCustomer } = useCustomer(presetCustomerId);
  const { data: settings } = useSettings();
  const symbol = settings?.currency_symbol ?? '₹';
  const createSale = useCreateSale();
  const { data: customers } = useCustomers({ search: customerSearch });
  const { data: completedSale } = useSale(completedSaleId ?? undefined);
  const { data: printerConnected } = usePrinterConnected();
  const printReceipt = usePrintSaleReceipt();
  const sharePdf = useShareSalePDF();

  const paymentTermsLabels: Record<PaymentTerms, string> = {
    due_on_receipt: t('sales.dueOnReceipt'),
    net_15: t('sales.net15'),
    net_30: t('sales.net30'),
  };

  const b2bPaymentMethodLabels: Record<PaymentMethod, string> = {
    credit: t('sales.credit'),
    cash: t('sales.cash'),
    card: t('sales.card'),
    transfer: t('sales.transfer'),
  };

  const startNewB2BSale = useCallback(() => {
    setAmountReceived('');
    setPaymentMethod('credit');
    setPaymentTerms('net_30');
    setCompletedSaleId(null);
    setCustomerSearch('');
    autoPrintAttempted.current = false;
    clear();
    setStep('cart');
  }, [clear]);

  useFocusEffect(
    useCallback(() => {
      return () => {
        if (step === 'complete') {
          startNewB2BSale();
        }
      };
    }, [step, startNewB2BSale])
  );

  useEffect(() => {
    if (!completedSale || !printerConnected || autoPrintAttempted.current) return;
    autoPrintAttempted.current = true;
    printReceipt.mutate(completedSale);
  }, [completedSale, printerConnected, printReceipt]);

  useEffect(() => {
    if (presetCustomer && !customerId) {
      setCustomer(presetCustomer.id, presetCustomer.name);
    }
  }, [presetCustomer, customerId, setCustomer]);

  const [discountType, setDiscountType] = useState<'amount' | 'percent'>('amount');
  const [discountInput, setDiscountInput] = useState('');

  const cartSubtotal = subtotal();
  const discountVal = parseFloat(discountInput) || 0;
  const discountAmount = discountType === 'percent' ? (cartSubtotal * discountVal) / 100 : discountVal;
  const taxableSubtotal = Math.max(0, cartSubtotal - discountAmount);

  const taxRate = settings?.tax_enabled === 'true' ? parseFloat(settings?.tax_rate ?? '0') || 0 : 0;
  const taxAmount = (taxableSubtotal * taxRate) / 100;
  const total = taxableSubtotal + taxAmount;

  const received = parseFloat(amountReceived) || 0;
  const change = paymentMethod === 'credit' ? 0 : Math.max(0, received - total);
  const selectedCustomer = customers?.find((c) => c.id === customerId);
  const dueDate = calculateDueDate(paymentTerms);
  const validation = validateB2BInvoice({ customerId, itemsCount: items.length });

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
      discountType,
      discountValue: discountVal,
      taxRate,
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

  /* Step: Complete */
  if (step === 'complete') {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center px-6">
          <View className="h-20 w-20 rounded-full bg-primary/10 items-center justify-center mb-4">
            <Icon as={CheckCircle2} size={52} className="text-primary" />
          </View>
          <Text className="text-2xl font-black text-foreground text-center">
            {t('sales.b2bInvoiceCreated')}
          </Text>
          <Text className="text-sm font-semibold text-muted-foreground mt-1">
            {completedSale?.saleNumber ?? t('sales.invoiceIssued')}
          </Text>

          <Card className="w-full max-w-[320px] p-5 rounded-card bg-card border border-border my-6 items-center shadow-sm">
            <Text className="text-xs uppercase font-extrabold tracking-wider text-muted-foreground mb-1">
              {t('sales.invoiceTotalAmount')}
            </Text>
            <Text className="text-3xl font-black text-primary ">
              {formatMoney(completedSale?.total ?? total, symbol)}
            </Text>
          </Card>

          <View className="w-full max-w-[320px] flex-row gap-3">
            <Button variant="outline" className="flex-1 min-h-[60px] py-3 rounded-2xl border-border" onPress={handleDone}>
              <Text className="font-semibold text-foreground text-center">{t('common.done')}</Text>
            </Button>
            <Button className="flex-1 min-h-[60px] py-3 rounded-2xl bg-primary shadow-sm" onPress={() => setShowPrintSheet(true)}>
              <Text className="font-semibold text-primary-foreground text-center">{t('sales.printOrShare')}</Text>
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

  /* Step: Checkout / Review */
  if (step === 'checkout') {
    return (
      <Screen>
        <PageHeader
          title={t('sales.reviewAndIssueInvoice')}
          subtitle={t('sales.reviewInvoiceSubtitle')}
          showBack
          onBack={() => setStep('cart')}
        />
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">

          <ScrollView className="flex-1 px-4 pt-4" keyboardShouldPersistTaps="handled" contentContainerClassName="pb-24">
            {/* Customer Overview Card */}
            <Card className="p-4 rounded-card bg-card border border-border mb-4 shadow-sm">
              <View className="flex-row items-center justify-between mb-2">
                <View className="flex-row items-center gap-2.5 flex-1">
                  <View className="h-10 w-10 rounded-xl bg-primary/10 items-center justify-center">
                    <Icon as={Building2} size={20} className="text-primary" />
                  </View>
                  <Text className="font-bold text-base text-foreground" numberOfLines={1}>
                    {selectedCustomer?.name ?? customerName}
                  </Text>
                </View>
                <Badge variant="secondary" className="py-1 px-2.5">
                  <Text className="text-xs font-semibold text-primary capitalize">
                    {paymentTermsLabels[paymentTerms]}
                  </Text>
                </Badge>
              </View>

              {selectedCustomer && (
                <Text className="text-xs font-medium text-muted-foreground mt-1">
                  {formatCustomerBalanceStatus(selectedCustomer.balance, symbol)}
                </Text>
              )}

              <View className="flex-row items-center gap-1.5 mt-3 pt-3 border-t border-border">
                <Icon as={Calendar} size={14} className="text-muted-foreground" />
                <Text className="text-xs font-medium text-muted-foreground">
                  {t('sales.paymentDueDateLabel')}: <Text className="font-bold text-foreground">{format(dueDate, 'MMM dd, yyyy')}</Text>
                </Text>
              </View>
            </Card>

            {/* Total Highlight Card with Discount & Tax */}
            <Card className="p-4 rounded-card bg-card border border-border mb-5 shadow-sm">
              {/* Discount Input Row */}
              <View className="mb-3">
                <View className="flex-row items-center justify-between mb-1.5">
                  <Text className="text-xs font-semibold text-foreground">{t('pos.discount')}</Text>
                  <View className="flex-row gap-1">
                    <Pressable
                      onPress={() => setDiscountType('amount')}
                      className={cn('px-2.5 py-1 rounded-lg border text-xs font-bold', discountType === 'amount' ? 'bg-primary border-primary' : 'bg-card border-border')}
                    >
                      <Text className={cn('text-xs font-bold', discountType === 'amount' ? 'text-primary-foreground' : 'text-muted-foreground')}>
                        {symbol}
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setDiscountType('percent')}
                      className={cn('px-2.5 py-1 rounded-lg border text-xs font-bold', discountType === 'percent' ? 'bg-primary border-primary' : 'bg-card border-border')}
                    >
                      <Text className={cn('text-xs font-bold', discountType === 'percent' ? 'text-primary-foreground' : 'text-muted-foreground')}>
                        %
                      </Text>
                    </Pressable>
                  </View>
                </View>
                <Input
                  placeholder={discountType === 'amount' ? `${symbol} 0` : '0%'}
                  value={discountInput}
                  onChangeText={setDiscountInput}
                  keyboardType="decimal-pad"
                  className="h-10 rounded-xl border border-border px-3 text-sm font-mono bg-background"
                />
              </View>

              <View className="flex-row items-center justify-between pb-2 border-b border-border mb-2">
                <Text className="text-xs font-semibold text-muted-foreground">{t('common.subtotal')}</Text>
                <Text className="text-sm font-bold text-foreground">{formatMoney(cartSubtotal, symbol)}</Text>
              </View>
              {discountAmount > 0 && (
                <View className="flex-row items-center justify-between pb-2 border-b border-border mb-2">
                  <Text className="text-xs font-semibold text-muted-foreground">
                    {t('pos.discount')} {discountType === 'percent' ? `(${discountVal}%)` : ''}
                  </Text>
                  <Text className="text-sm font-bold text-destructive">-{formatMoney(discountAmount, symbol)}</Text>
                </View>
              )}
              {taxAmount > 0 && (
                <View className="flex-row items-center justify-between pb-2 border-b border-border mb-2">
                  <Text className="text-xs font-semibold text-muted-foreground">
                    {settings?.tax_label || 'Tax'} ({taxRate}%)
                  </Text>
                  <Text className="text-sm font-bold text-primary">+{formatMoney(taxAmount, symbol)}</Text>
                </View>
              )}
              <View className="flex-row items-center justify-between pt-1">
                <Text className="text-sm font-black text-foreground">{t('sales.invoiceTotalAmount')}</Text>
                <Text className="text-2xl font-black text-primary">{formatMoney(total, symbol)}</Text>
              </View>
            </Card>

            {/* Payment Settlement Method */}
            <Text className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 px-1">
              {t('sales.paymentSettlement')}
            </Text>
            <View className="flex-row gap-2 mb-6">
              {(['credit', 'cash', 'card', 'transfer'] as PaymentMethod[]).map((m) => (
                <Pressable
                  key={m}
                  onPress={() => setPaymentMethod(m)}
                  className={cn( 'flex-1 items-center justify-center rounded-xl border py-3 px-1 active:opacity-90', paymentMethod === m ? 'border-primary bg-primary/10' : 'border-border bg-card' )}
                >
                  <Text
                    className={cn( 'text-xs font-semibold capitalize text-center', paymentMethod === m ? 'text-primary' : 'text-muted-foreground' )}
                  >
                    {b2bPaymentMethodLabels[m]}
                  </Text>
                </Pressable>
              ))}
            </View>

            {paymentMethod === 'credit' ? (
              <View className="rounded-2xl p-4 mb-6 flex-row items-center gap-3 bg-warning/10 border border-warning/20">
                <Icon as={ShieldCheck} size={20} className="text-warning" />
                <Text className="text-xs font-medium text-warning flex-1">
                  {t('sales.creditBilledNotice', {
                    total: formatMoney(total, symbol),
                    name: customerName,
                    date: format(dueDate, 'MMM d, yyyy'),
                  })}
                </Text>
              </View>
            ) : (
              <View className="mb-6">
                <Text className="text-xs font-bold uppercase tracking-wider text-muted-foreground px-1 mb-2">
                  {t('sales.amountReceived')}
                </Text>
                <Input
                  placeholder={`${symbol} 0`}
                  value={amountReceived}
                  onChangeText={setAmountReceived}
                  keyboardType="decimal-pad"
                  className="text-xl h-14 rounded-2xl bg-card px-4 mb-3"
                />
                <View className="flex-row justify-between items-center px-1">
                  <Text className="text-xs font-medium text-muted-foreground">{t('sales.changeDue')}</Text>
                  <Text className="text-base font-bold text-foreground">
                    {formatMoney(change, symbol)}
                  </Text>
                </View>
              </View>
            )}

            {(() => {
              const qrInfo = settings ? getEffectiveQrCodeUrl(settings, total) : null;
              if (!qrInfo) return null;
              return (
                <View className="items-center justify-center p-4 rounded-2xl bg-card border border-border mb-6 shadow-sm">
                  <Text className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
                    {t('settings.scanToPay')}
                  </Text>
                  {qrInfo.isImage ? (
                    <Image source={{ uri: qrInfo.url }} className="w-36 h-36 rounded-xl border border-border bg-white" resizeMode="contain" />
                  ) : (
                    <View className="p-2 bg-white rounded-xl border border-border">
                      <QRCode value={qrInfo.url} size={130} />
                    </View>
                  )}
                  {!!qrInfo.label && (
                    <Text className="text-xs font-mono font-bold text-foreground mt-2">{qrInfo.label}</Text>
                  )}
                </View>
              );
            })()}
          </ScrollView>

          <View className="px-4 pb-6 pt-3 border-t border-border bg-card">
            <Button
              onPress={completeSale}
              loading={createSale.isPending}
              disabled={paymentMethod !== 'credit' && received < total}
              className="min-h-[60px] py-3 rounded-2xl bg-primary shadow-sm"
            >
              <Text className="text-base font-bold text-primary-foreground text-center">{t('sales.confirmAndIssueInvoice')}</Text>
            </Button>
          </View>
        </KeyboardAvoidingView>
      </Screen>
    );
  }

  return (
    <Screen>
      <PageHeader
        title={t('sales.b2bWholesaleInvoice')}
        subtitle={t('sales.b2bSubtitle')}
        showBack
        onBack={() => {
          clear();
          router.replace('/(tabs)/sales');
        }}
      />

      <ScrollView className="flex-1" contentContainerClassName="px-4 pt-3 pb-6">
        {/* Customer Identity Section */}
        <Text className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground mb-2 px-1">
          {t('sales.customerIdentity')}
        </Text>

        {customerId ? (
          <Card className="p-4 rounded-card bg-card border border-border mb-5 shadow-sm">
            <View className="flex-row items-center justify-between mb-2">
              <View className="flex-row items-center gap-2.5 flex-1">
                <View className="h-10 w-10 rounded-xl bg-primary/10 items-center justify-center">
                  <Icon as={Building2} size={20} className="text-primary" />
                </View>
                <View className="flex-1">
                  <Text className="font-bold text-base text-foreground" numberOfLines={1}>
                    {customerName}
                  </Text>
                  {selectedCustomer?.phone && (
                    <View className="flex-row items-center gap-1 mt-0.5">
                      <Icon as={Phone} size={12} className="text-muted-foreground" />
                      <Text className="text-xs font-medium text-muted-foreground">
                        {selectedCustomer.phone}
                      </Text>
                    </View>
                  )}
                </View>
              </View>
              <Pressable
                onPress={() => setCustomer(null, t('sales.walkIn'))}
                className="h-8 w-8 rounded-full bg-muted items-center justify-center active:opacity-80 ml-2"
                accessibilityLabel="Deselect customer"
              >
                <Icon as={X} size={16} className="text-muted-foreground" />
              </Pressable>
            </View>

            {selectedCustomer && (
              <View className="mt-2 pt-2 border-t border-border flex-row items-center justify-between">
                <Text className="text-xs font-medium text-muted-foreground">{t('sales.accountBalance')}</Text>
                <Badge variant="outline" className="py-0.5 px-2.5">
                  <Text className="text-xs font-semibold text-foreground">
                    {formatCustomerBalanceStatus(selectedCustomer.balance, symbol)}
                  </Text>
                </Badge>
              </View>
            )}
          </Card>
        ) : (
          <Combobox
            placeholder={t('sales.searchCustomerPlaceholder')}
            searchPlaceholder={t('sales.typeCustomerName')}
            value={customerId}
            items={customers ?? []}
            getItemValue={(c) => c.id}
            getItemLabel={(c) => c.name}
            getItemSubtitle={(c) => (c.phone ? `${t('common.phone')}: ${c.phone}` : undefined)}
            onSelect={(customer) => setCustomer(customer?.id ?? null, customer?.name ?? t('sales.walkIn'))}
            onSearchChange={setCustomerSearch}
            searchQuery={customerSearch}
            emptyText={t('sales.noMatchingCustomers')}
            quickAddLabel={t('sales.newB2bCustomer')}
            onQuickAdd={() => router.navigate({ pathname: '/(tabs)/more/customers/new', params: { returnTo: 'b2b' } })}
          />
        )}

        {/* Payment Terms Selector */}
        <Text className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground mb-2 px-1">
          {t('sales.paymentTermsAndDueDate')}
        </Text>
        <Card className="p-4 rounded-card bg-card border border-border mb-5 shadow-sm">
          <View className="flex-row gap-2 mb-3">
            {(['due_on_receipt', 'net_15', 'net_30'] as PaymentTerms[]).map((term) => (
              <Pressable
                key={term}
                onPress={() => setPaymentTerms(term)}
                className={cn( 'flex-1 items-center justify-center rounded-xl py-2.5 px-1 border active:opacity-90', paymentTerms === term ? 'border-primary bg-primary/10' : 'border-border bg-muted' )}
              >
                <Text
                  className={cn( 'text-xs font-semibold capitalize text-center', paymentTerms === term ? 'text-primary' : 'text-muted-foreground' )}
                >
                  {paymentTermsLabels[term]}
                </Text>
              </Pressable>
            ))}
          </View>

          <View className="flex-row items-center justify-between pt-2.5 border-t border-border">
            <View className="flex-row items-center gap-2">
              <Icon as={Calendar} size={16} className="text-muted-foreground" />
              <Text className="text-xs font-medium text-muted-foreground">
                {t('sales.paymentDueDateLabel')}
              </Text>
            </View>
            <Text className="text-xs font-bold text-foreground">
              {format(dueDate, 'EEE, MMM dd, yyyy')}
            </Text>
          </View>
        </Card>

        {/* Product Selection */}
        <Text className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground mb-2 px-1">
          {t('sales.selectInvoiceProducts')}
        </Text>
        <ProductPicker currencySymbol={symbol} hideHeader />

        {/* Added Items Section */}
        {items.length > 0 && (
          <View className="mt-6">
            <View className="flex-row items-center justify-between mb-3 px-1">
              <Text className="text-base font-bold text-foreground flex-1 pr-2">
                {t('sales.invoiceLineItemsCount', { count: items.length })}
              </Text>
              <Pressable onPress={() => clear()} className="px-2 py-1 flex-shrink-0">
                <Text className="text-xs font-semibold text-destructive">{t('sales.clearAll')}</Text>
              </Pressable>
            </View>
            {items.map((item) => (
              <CartLine key={item.productId} item={item} currencySymbol={symbol} />
            ))}
          </View>
        )}
      </ScrollView>

      {/* Sticky Bottom Summary Bar */}
      <View className="px-4 pb-6 pt-3 border-t border-border bg-card">
        <View className="flex-row items-center justify-between mb-3">
          <View>
            <Text className="text-xs font-medium text-muted-foreground">
              {t('sales.subtotalAmount')}
            </Text>
            <Text className="text-xs font-bold text-primary ">
              {formatB2BCheckoutSummary(items.length, total, symbol)}
            </Text>
          </View>
          <Text className="text-2xl font-black text-foreground">
            {formatMoney(total, symbol)}
          </Text>
        </View>

        <Button
          onPress={() => setStep('checkout')}
          disabled={!validation.valid}
          className="min-h-[60px] py-3 rounded-2xl bg-primary flex-row items-center justify-center gap-2 shadow-sm"
        >
          <Text className="text-base font-bold text-primary-foreground text-center">
            {validation.valid ? t('sales.reviewB2bInvoice') : validation.reason}
          </Text>
          {validation.valid && <Icon as={ArrowRight} size={18} className="text-primary-foreground" />}
        </Button>
      </View>
    </Screen>
  );
}
