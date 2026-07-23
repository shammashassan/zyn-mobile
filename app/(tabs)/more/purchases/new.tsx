import * as React from 'react';
import { useState } from 'react';
import { View, Pressable, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { X, Search, Plus, Trash2, CheckCircle2 } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

import { Card } from '@/components/ui/card';
import { PrintActionSheet } from '@/components/shared/print-action-sheet';
import { useSuppliers, useCreateSupplier } from '@/hooks/useSuppliers';
import { useProducts } from '@/hooks/useProducts';
import { useCreatePurchase, usePurchase } from '@/hooks/usePurchases';
import { usePrintPurchaseReceipt, useSharePurchasePDF } from '@/hooks/usePrinting';
import { useSettings } from '@/hooks/useSettings';
import { formatMoney } from '@/lib/currency';
import { cn } from '@/lib/utils';
import type { PurchaseLine } from '@/repositories/purchases.repo';

type PaymentMethod = 'cash' | 'card' | 'transfer' | 'credit';

export default function NewPurchase() {
  const { supplierId: presetSupplierId } = useLocalSearchParams<{ supplierId?: string }>();
  const { data: settings } = useSettings();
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

  const filteredProducts = (allProducts ?? []).filter((p) =>
    productSearch ? p.name.toLowerCase().includes(productSearch.toLowerCase()) : false,
  );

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
    if (!supplierId || items.length === 0) return;
    const supplierName = selectedSupplier?.name ?? newSupplierName;
    const paid = paymentMethod === 'credit' ? 0 : parseFloat(amountPaid) || 0;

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
          <CheckCircle2 size={64} color="#16a34a" />
          <Text className="text-2xl font-bold mt-4">Purchase Saved</Text>
          <Text className="text-neutral-500 mt-1">{createdPurchase.purchaseNumber}</Text>
          <Text className="text-3xl font-bold mt-4">{formatMoney(createdPurchase.total, symbol)}</Text>
          <Text className="text-neutral-500 mt-1">Stock updated ✓</Text>

          <View className="flex-row gap-3 mt-10 w-full">
            <Button variant="outline" className="flex-1" onPress={() => router.replace('/more/purchases')}>
              <Text>Done</Text>
            </Button>
            <Button className="flex-1" onPress={() => setShowPrintSheet(true)}>
              <Text>Print / Share</Text>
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
              // PrintActionSheet already communicates disabled state when no printer is connected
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

  return (
    <Screen>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
        <View className="flex-row items-center justify-between px-4 pt-2 pb-2">
          <Text className="text-lg font-semibold">New Purchase</Text>
          <Pressable onPress={() => router.replace('/more/purchases')} className="p-2">
            <X size={20} color="#64748b" />
          </Pressable>
        </View>

        <ScrollView className="flex-1 px-4" keyboardShouldPersistTaps="handled">
          <Text className="text-sm font-medium mb-2 text-neutral-700">Supplier</Text>
          {selectedSupplier ? (
            <Card className="mb-4 flex-row items-center justify-between">
              <Text className="font-medium">{selectedSupplier.name}</Text>
              <Pressable onPress={() => setSupplierId(null)}>
                <Text className="text-primary text-sm">Change</Text>
              </Pressable>
            </Card>
          ) : (
            <>
              <View className="flex-row items-center rounded-input border border-border dark:border-border-dark bg-white dark:bg-surface-dark px-3 mb-2">
                <Search size={16} color="#64748b" />
                <Input
                  placeholder="Search supplier..."
                  value={supplierSearch}
                  onChangeText={setSupplierSearch}
                  className="border-0 bg-transparent flex-1 h-11"
                />
              </View>
              {(suppliers ?? []).slice(0, 5).map((s) => (
                <Pressable key={s.id} onPress={() => setSupplierId(s.id)} className="py-2 border-b border-border dark:border-border-dark">
                  <Text>{s.name}</Text>
                </Pressable>
              ))}
              {!showNewSupplier ? (
                <Pressable onPress={() => setShowNewSupplier(true)} className="py-3">
                  <Text className="text-primary font-medium">+ New Supplier</Text>
                </Pressable>
              ) : (
                <View className="flex-row gap-2 mb-4 mt-2">
                  <Input
                    value={newSupplierName}
                    onChangeText={setNewSupplierName}
                    placeholder="Supplier name"
                    className="flex-1"
                  />
                  <Button size="sm" onPress={addNewSupplier} loading={createSupplier.isPending}>
                    <Text>Add</Text>
                  </Button>
                </View>
              )}
            </>
          )}

          <Text className="text-sm font-medium mb-2 mt-4 text-neutral-700">Items</Text>
          <View className="flex-row items-center rounded-input border border-border dark:border-border-dark bg-white dark:bg-surface-dark px-3 mb-2">
            <Search size={16} color="#64748b" />
            <Input
              placeholder="Search product to add..."
              value={productSearch}
              onChangeText={setProductSearch}
              className="border-0 bg-transparent flex-1 h-11"
            />
          </View>
          {productSearch.length > 0 &&
            filteredProducts.slice(0, 5).map((p) => (
              <Pressable
                key={p.id}
                onPress={() => addProduct(p)}
                className="flex-row items-center justify-between py-2 border-b border-border dark:border-border-dark"
              >
                <Text>{p.name}</Text>
                <Plus size={16} color="#2563eb" />
              </Pressable>
            ))}

          {items.map((item) => (
            <Card key={item.productId} className="mt-2">
              <View className="flex-row items-center justify-between mb-2">
                <Text className="font-medium flex-1" numberOfLines={1}>
                  {item.productName}
                </Text>
                <Pressable onPress={() => removeLine(item.productId)}>
                  <Trash2 size={16} color="#dc2626" />
                </Pressable>
              </View>
              <View className="flex-row gap-2">
                <View className="flex-1">
                  <Text className="text-xs text-neutral-500 mb-1">Qty ({item.unit})</Text>
                  <Input
                    value={String(item.quantity)}
                    onChangeText={(v) => updateLine(item.productId, { quantity: parseFloat(v) || 0 })}
                    keyboardType="decimal-pad"
                    className="h-10"
                  />
                </View>
                <View className="flex-1">
                  <Text className="text-xs text-neutral-500 mb-1">Unit Cost</Text>
                  <Input
                    value={String(item.unitCost)}
                    onChangeText={(v) => updateLine(item.productId, { unitCost: parseFloat(v) || 0 })}
                    keyboardType="decimal-pad"
                    className="h-10"
                  />
                </View>
                <View className="w-20 items-end justify-end pb-2">
                  <Text className="font-semibold">{formatMoney(item.unitCost * item.quantity, symbol)}</Text>
                </View>
              </View>
            </Card>
          ))}

          {items.length > 0 && (
            <View className="flex-row justify-between mt-3 mb-4">
              <Text className="font-semibold">Subtotal</Text>
              <Text className="font-bold">{formatMoney(subtotal, symbol)}</Text>
            </View>
          )}

          <Text className="text-sm font-medium mb-2 mt-2 text-neutral-700">Payment</Text>
          <View className="flex-row gap-2 mb-4">
            {(['cash', 'card', 'transfer', 'credit'] as PaymentMethod[]).map((m) => (
              <Pressable
                key={m}
                onPress={() => setPaymentMethod(m)}
                className={cn(
                  'flex-1 items-center rounded-btn border py-2.5 capitalize',
                  paymentMethod === m ? 'border-primary bg-primary-light' : 'border-border',
                )}
              >
                <Text className={cn('text-xs', paymentMethod === m && 'text-primary font-semibold')}>{m}</Text>
              </Pressable>
            ))}
          </View>

          {paymentMethod !== 'credit' && (
            <>
              <Text className="text-sm font-medium mb-2 text-neutral-700">Amount Paid</Text>
              <Input
                value={amountPaid}
                onChangeText={setAmountPaid}
                keyboardType="decimal-pad"
                placeholder={formatMoney(subtotal, symbol)}
                className="mb-4"
              />
            </>
          )}

          <Text className="text-sm font-medium mb-2 text-neutral-700">Note (optional)</Text>
          <Input value={notes} onChangeText={setNotes} className="mb-8" />
        </ScrollView>

        <View className="px-4 pb-6 pt-3 border-t border-border dark:border-border-dark">
          <Button
            onPress={savePurchase}
            loading={createPurchase.isPending}
            disabled={!supplierId || items.length === 0}
          >
            <Text>Save Purchase ✓</Text>
          </Button>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
