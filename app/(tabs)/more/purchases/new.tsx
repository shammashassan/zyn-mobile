import * as React from 'react';
import { useState, useEffect } from 'react';
import { View, Pressable, ScrollView, KeyboardAvoidingView, Platform, Keyboard } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { X, Trash2, CheckCircle2, Factory, ArrowRight, ShieldCheck, Building2, Phone } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Combobox } from '@/components/ui/combobox';
import { PrintActionSheet } from '@/components/shared/print-action-sheet';
import { useSuppliers, useCreateSupplier } from '@/hooks/useSuppliers';
import { useProducts } from '@/hooks/useProducts';
import { useCreatePurchase, usePurchase } from '@/hooks/usePurchases';
import { usePrintPurchaseReceipt, useSharePurchasePDF } from '@/hooks/usePrinting';
import { useSettings } from '@/hooks/useSettings';
import { useTranslation } from '@/lib/i18n';
import { formatMoney } from '@/lib/currency';
import { cn } from '@/lib/utils';
import type { PurchaseLine } from '@/repositories/purchases.repo';
import { validatePurchaseOrder } from '@/components/purchases/purchase-summary';
import { useFormBackHandler } from '@/hooks/useFormBackHandler';
import { PageHeader } from '@/components/shared/page-header';

type PaymentMethod = 'cash' | 'card' | 'transfer' | 'credit';

function PurchaseLineItem({ item, symbol, onUpdate, onRemove, t }: { item: PurchaseLine, symbol: string, onUpdate: (id: string, patch: Partial<PurchaseLine>) => void, onRemove: (id: string) => void, t: any }) {
  const [localQuantity, setLocalQuantity] = useState(String(item.quantity));
  const [localUnitCost, setLocalUnitCost] = useState(String(item.unitCost));

  useEffect(() => {
    const num = parseFloat(localQuantity);
    if (isNaN(num) || num !== item.quantity) {
      // eslint-disable-next-line
      setLocalQuantity(String(item.quantity));
    }
  }, [item.quantity, localQuantity]);

  useEffect(() => {
    const num = parseFloat(localUnitCost);
    if (isNaN(num) || num !== item.unitCost) {
      // eslint-disable-next-line
      setLocalUnitCost(String(item.unitCost));
    }
  }, [item.unitCost, localUnitCost]);

  function handleQuantityChange(v: string) {
    setLocalQuantity(v);
    if (v === '' || v === '.') return;
    const num = parseFloat(v);
    if (!isNaN(num)) onUpdate(item.productId, { quantity: num });
  }

  function handleUnitCostChange(v: string) {
    setLocalUnitCost(v);
    if (v === '' || v === '.') return;
    const num = parseFloat(v);
    if (!isNaN(num)) onUpdate(item.productId, { unitCost: num });
  }

  function handleQuantityBlur() {
    const num = parseFloat(localQuantity);
    if (isNaN(num) || num < 0) setLocalQuantity(String(item.quantity));
  }

  function handleUnitCostBlur() {
    const num = parseFloat(localUnitCost);
    if (isNaN(num) || num < 0) setLocalUnitCost(String(item.unitCost));
  }

  return (
    <Card className="mb-3 rounded-3xl p-4 border border-border bg-card">
      <View className="flex-row items-center justify-between mb-2 pb-2 border-b border-border">
        <Text className="font-bold text-base text-foreground flex-1" numberOfLines={1}>
          {item.productName}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${t('common.delete')} ${item.productName}`}
          onPress={() => onRemove(item.productId)}
          className="p-1"
        >
          <Icon as={Trash2} size={18} className="text-destructive" />
        </Pressable>
      </View>

      <View className="flex-row items-center gap-3">
        <View className="flex-1">
          <Text className="text-[11px] font-semibold text-muted-foreground mb-1">{t('purchases.qtyWithUnit', { unit: item.unit })}</Text>
          <Input
            value={localQuantity}
            onChangeText={handleQuantityChange}
            onEndEditing={handleQuantityBlur}
            onBlur={handleQuantityBlur}
            keyboardType="decimal-pad"
            className="h-11 rounded-xl bg-muted border border-border px-3 text-sm font-medium"
          />
        </View>

        <View className="flex-1">
          <Text className="text-[11px] font-semibold text-muted-foreground mb-1">{t('purchases.unitCostWithSymbol', { symbol })}</Text>
          <Input
            value={localUnitCost}
            onChangeText={handleUnitCostChange}
            onEndEditing={handleUnitCostBlur}
            onBlur={handleUnitCostBlur}
            keyboardType="decimal-pad"
            className="h-11 rounded-xl bg-muted border border-border px-3 text-sm font-medium"
          />
        </View>

        <View className="w-24 items-end justify-end pb-1">
          <Text className="text-[10px] font-bold text-muted-foreground uppercase">{t('common.subtotal')}</Text>
          <Text className="font-extrabold text-sm text-primary">
            {formatMoney(item.unitCost * item.quantity, symbol)}
          </Text>
        </View>
      </View>
    </Card>
  );
}

export default function NewPurchase() {
  const { t } = useTranslation();
  const { supplierId: presetSupplierId } = useLocalSearchParams<{ supplierId?: string }>();
  const { data: settings } = useSettings();
  useFormBackHandler('/more/purchases');
  const symbol = settings?.currency_symbol ?? '₹';

  const [supplierId, setSupplierId] = useState<string | null>(presetSupplierId ?? null);
  const [supplierSearch, setSupplierSearch] = useState('');
  const [showNewSupplier, setShowNewSupplier] = useState(false);
  const [newSupplierName, setNewSupplierName] = useState('');

  const [productSearch, setProductSearch] = useState('');
  const [items, setItems] = useState<PurchaseLine[]>([]);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [amountPaid, setAmountPaid] = useState('');
  const [notes, setNotes] = useState('');

  const [createdPurchaseId, setCreatedPurchaseId] = useState<string | null>(null);
  const [showPrintSheet, setShowPrintSheet] = useState(false);

  const { data: suppliers } = useSuppliers({ search: supplierSearch });
  const { data: allProducts } = useProducts({ stockFilter: 'all' });
  const createPurchase = useCreatePurchase();
  const createSupplier = useCreateSupplier();
  const { data: createdPurchase } = usePurchase(createdPurchaseId ?? undefined);
  const printReceipt = usePrintPurchaseReceipt();
  const sharePdf = useSharePurchasePDF();

  const selectedSupplier = suppliers?.find((s) => s.id === supplierId);
  const subtotal = items.reduce((sum, i) => sum + i.unitCost * i.quantity, 0);
  const validation = validatePurchaseOrder({ supplierId, itemsCount: items.length });

  function addProduct(product: NonNullable<typeof allProducts>[number]) {
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        return prev.map((i) => (i.productId === product.id ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [
        ...prev,
        {
          productId: product.id,
          productName: product.name,
          unit: product.unit,
          quantity: 1,
          unitCost: product.costPrice,
        },
      ];
    });
    setProductSearch('');
  }

  function updateLine(productId: string, patch: Partial<PurchaseLine>) {
    setItems((prev) => prev.map((i) => (i.productId === productId ? { ...i, ...patch } : i)));
  }

  function removeLine(productId: string) {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  }

  async function addNewSupplier() {
    if (!newSupplierName.trim()) return;
    const supplier = await createSupplier.mutateAsync({
      name: newSupplierName.trim(),
      phone: null,
      email: null,
      address: null,
      contactPerson: null,
      notes: null,
    });
    setSupplierId(supplier.id);
    setShowNewSupplier(false);
    setNewSupplierName('');
  }

  async function savePurchase() {
    if (!validation.valid || !supplierId) return;
    const supplierName = selectedSupplier?.name ?? newSupplierName;
    const paid = paymentMethod === 'credit' ? 0 : parseFloat(amountPaid) || subtotal;

    const purchase = await createPurchase.mutateAsync({
      supplierId,
      supplierName,
      items,
      paymentMethod,
      amountPaid: paid,
      notes: notes || undefined,
    });
    setCreatedPurchaseId(purchase.id);
    setShowPrintSheet(true);
  }

  if (createdPurchaseId && createdPurchase) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center px-6">
          <View className="h-20 w-20 rounded-full bg-primary/10 items-center justify-center mb-4">
            <Icon as={CheckCircle2} size={52} className="text-primary" />
          </View>
          <Text className="text-2xl font-bold text-foreground text-center">
            {t('purchases.purchaseOrderSaved')}
          </Text>
          <Text className="text-sm font-medium text-muted-foreground mt-1">
            {createdPurchase.purchaseNumber}
          </Text>

          <View style={{ maxWidth: 320 }} className="my-6 w-full items-center rounded-3xl bg-muted px-8 py-5 border border-border">
            <Text className="text-xs uppercase font-bold tracking-wider text-muted-foreground mb-1">
              {t('purchases.totalOrderSpend')}
            </Text>
            <Text className="text-3xl font-extrabold text-primary">
              {formatMoney(createdPurchase.total, symbol)}
            </Text>
            <View className="mt-2 rounded-full bg-primary/10 px-3 py-1">
              <Text className="text-xs font-bold text-primary">{t('purchases.stockUpdated')}</Text>
            </View>
          </View>

          <View style={{ maxWidth: 320 }} className="flex-row gap-3 mt-4 w-full">
            <Button variant="outline" className="flex-1 min-h-[60px] py-3 rounded-2xl border-border" onPress={() => router.replace('/more/purchases')}>
              <Text className="font-semibold text-center text-foreground">{t('purchases.done')}</Text>
            </Button>
            <Button className="flex-1 min-h-[60px] py-3 rounded-2xl bg-primary" onPress={() => setShowPrintSheet(true)}>
              <Text className="font-semibold text-primary-foreground text-center">{t('purchases.printOrShare')}</Text>
            </Button>
          </View>
        </View>

        <PrintActionSheet
          visible={showPrintSheet}
          onClose={() => setShowPrintSheet(false)}
          printing={printReceipt.isPending}
          sharingPdf={sharePdf.isPending}
          onPrintThermal={async () => {
            try {
              await printReceipt.mutateAsync(createdPurchase);
              setShowPrintSheet(false);
            } catch {
              // PrintActionSheet handles feedback
            }
          }}
          onSharePDF={async () => {
            await sharePdf.mutateAsync(createdPurchase);
            setShowPrintSheet(false);
          }}
        />
      </Screen>
    );
  }

  const validationButtonText = validation.valid
    ? t('purchases.saveAndReceiveStock')
    : validation.reason === 'Select a supplier'
      ? t('purchases.selectSupplierError')
      : validation.reason === 'Add at least one product'
        ? t('purchases.addProductError')
        : validation.reason;

  return (
    <Screen>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">

        <PageHeader
          title={t('purchases.newPurchaseOrder')}
          showBack
          onBack={() => router.replace('/more/purchases')}
          className="border-b border-border pb-3"
        />

        <ScrollView className="flex-1 px-4 pt-4" keyboardShouldPersistTaps="handled">
          {/* Supplier Selection / Supplier Card */}
          {supplierId && selectedSupplier ? (
            <View className="mb-4">
              <Text className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5 px-1">
                {t('purchases.supplierVendor')}
              </Text>
              <Card className="p-4 rounded-card bg-card border border-border shadow-sm">
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center gap-2.5 flex-1">
                    <View className="h-10 w-10 rounded-xl bg-primary/10 items-center justify-center">
                      <Icon as={Building2} size={20} className="text-primary" />
                    </View>
                    <View className="flex-1">
                      <Text className="font-bold text-base text-foreground" numberOfLines={1}>
                        {selectedSupplier.name}
                      </Text>
                      {selectedSupplier.phone && (
                        <View className="flex-row items-center gap-1 mt-0.5">
                          <Icon as={Phone} size={12} className="text-muted-foreground" />
                          <Text className="text-xs font-medium text-muted-foreground">
                            {selectedSupplier.phone}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                  <Pressable
                    onPress={() => setSupplierId(null)}
                    className="h-8 w-8 rounded-full bg-muted items-center justify-center active:opacity-80 ml-2"
                    accessibilityLabel="Remove or change supplier"
                  >
                    <Icon as={X} size={16} className="text-muted-foreground" />
                  </Pressable>
                </View>
              </Card>
            </View>
          ) : (
            <Combobox
              label={t('purchases.supplierVendor')}
              placeholder={t('purchases.searchVendorPlaceholder')}
              searchPlaceholder={t('purchases.typeVendorName')}
              value={supplierId}
              items={suppliers ?? []}
              getItemValue={(s) => s.id}
              getItemLabel={(s) => s.name}
              getItemSubtitle={(s) => (s.phone ? `${t('common.phone')}: ${s.phone}` : undefined)}
              onSelect={(supplier) => setSupplierId(supplier?.id ?? null)}
              onSearchChange={setSupplierSearch}
              searchQuery={supplierSearch}
              emptyText={t('purchases.noRegisteredSuppliers')}
              quickAddLabel={t('purchases.addNewSupplier')}
              onQuickAdd={() => setShowNewSupplier(true)}
            />
          )}

          {showNewSupplier && (
            <Card className="p-3 rounded-2xl border border-border mb-4 bg-card">
              <Text className="text-xs font-bold text-muted-foreground mb-2">{t('purchases.addNewVendor')}</Text>
              <View className="flex-row gap-2">
                <Input
                  value={newSupplierName}
                  onChangeText={setNewSupplierName}
                  placeholder={t('purchases.vendorCompanyName')}
                  className="flex-1 h-11 rounded-xl"
                />
                <Button className="h-11 rounded-xl bg-primary px-4" onPress={addNewSupplier} loading={createSupplier.isPending}>
                  <Text className="font-bold text-primary-foreground">{t('common.add')}</Text>
                </Button>
              </View>
            </Card>
          )}

          {/* Product Items Selection Combobox */}
          <Combobox
            label={t('purchases.purchaseLineItems', { count: items.length })}
            placeholder={t('purchases.searchProductPlaceholder')}
            searchPlaceholder={t('products.searchPlaceholder')}
            value={null}
            items={allProducts ?? []}
            getItemValue={(p) => p.id}
            getItemLabel={(p) => p.name}
            getItemSubtitle={(p) => `${t('purchases.cost')}: ${formatMoney(p.costPrice, symbol)} | ${t('products.inStock')}: ${p.stockQuantity} ${p.unit}`}
            getItemBadge={(p) => p.unit}
            onSelect={(product) => {
              if (product) addProduct(product);
            }}
            onSearchChange={setProductSearch}
            searchQuery={productSearch}
            emptyText={t('purchases.noMatchingProducts')}
          />

          {items.map((item) => (
            <PurchaseLineItem
              key={item.productId}
              item={item}
              symbol={symbol}
              onUpdate={updateLine}
              onRemove={removeLine}
              t={t}
            />
          ))}

          {/* Payment Method Section */}
          <Text className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 mt-2 px-1">
            {t('purchases.paymentSettlement')}
          </Text>
          <View className="flex-row gap-2 mb-4">
            {(['cash', 'card', 'transfer', 'credit'] as PaymentMethod[]).map((m) => {
              const label =
                m === 'cash'
                  ? t('sales.cash')
                  : m === 'card'
                    ? t('sales.card')
                    : m === 'transfer'
                      ? t('purchases.transfer')
                      : t('sales.credit');
              return (
                <Pressable
                  key={m}
                  onPress={() => setPaymentMethod(m)}
                  className={cn( 'flex-1 items-center justify-center rounded-2xl border py-3 capitalize', paymentMethod === m ? 'border-primary bg-primary/10' : 'border-border bg-card' )}
                >
                  <Text
                    className={cn( 'text-xs font-semibold', paymentMethod === m ? 'text-primary font-bold' : 'text-muted-foreground' )}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {paymentMethod === 'credit' ? (
            <View className="rounded-2xl px-4 py-3.5 mb-4 flex-row items-center gap-3 bg-warning/10 border border-warning/20">
              <Icon as={ShieldCheck} size={20} className="text-warning" />
              <Text className="text-xs font-medium text-warning flex-1">
                {t('purchases.creditBilledNotice', {
                  amount: formatMoney(subtotal, symbol),
                  supplier: selectedSupplier?.name ?? t('purchases.supplier'),
                })}
              </Text>
            </View>
          ) : (
            <View className="mb-4">
              <Text className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1 px-1">
                {t('purchases.amountPaid')}
              </Text>
              <Input
                value={amountPaid}
                onChangeText={setAmountPaid}
                keyboardType="decimal-pad"
                placeholder={`${symbol} ${subtotal > 0 ? subtotal : '0.00'}`}
                className="h-12 rounded-2xl bg-card border border-border px-4 text-sm font-medium"
              />
            </View>
          )}

          <Text className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1 px-1">
            {t('purchases.notesOptional')}
          </Text>
          <Input
            value={notes}
            onChangeText={setNotes}
            placeholder={t('purchases.notesPlaceholder')}
            className="h-12 rounded-2xl bg-card border border-border px-4 text-sm font-medium mb-8"
          />
        </ScrollView>

        {/* Sticky Footer Action Bar */}
        <View className="px-4 pb-6 pt-3 border-t border-border bg-background">
          <View className="flex-row items-center justify-between mb-2">
            <Text className="text-xs font-medium text-muted-foreground">{t('purchases.orderSubtotal')}</Text>
            <Text className="text-xl font-extrabold text-foreground">
              {formatMoney(subtotal, symbol)}
            </Text>
          </View>
          <Button
            onPress={savePurchase}
            loading={createPurchase.isPending}
            disabled={!validation.valid}
            className="min-h-[60px] py-3 rounded-2xl bg-primary flex-row items-center justify-center gap-2"
          >
            <Text className="text-base font-bold text-primary-foreground text-center">
              {validationButtonText}
            </Text>
            {validation.valid && <Icon as={ArrowRight} size={18} className="text-primary-foreground" />}
          </Button>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
