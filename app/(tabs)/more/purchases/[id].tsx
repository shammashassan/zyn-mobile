import * as React from 'react';
import { useState } from 'react';
import { View, Pressable } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useColorScheme } from 'nativewind';
import { ChevronLeft, Printer } from 'lucide-react-native';
import { ScrollScreen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PrintActionSheet } from '@/components/shared/print-action-sheet';
import { usePurchase } from '@/hooks/usePurchases';
import { usePrintPurchaseReceipt, useSharePurchasePDF } from '@/hooks/usePrinting';
import { useSettings } from '@/hooks/useSettings';
import { formatMoney } from '@/lib/currency';
import { format } from 'date-fns';

export default function PurchaseDetail() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: purchase, isLoading } = usePurchase(id);
  const { data: settings } = useSettings();
  const symbol = settings?.currency_symbol ?? '₹';
  const [showPrintSheet, setShowPrintSheet] = useState(false);
  const printReceipt = usePrintPurchaseReceipt();
  const sharePdf = useSharePurchasePDF();

  if (isLoading || !purchase) {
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
        <Text className="text-lg font-semibold ml-1 text-neutral-900 dark:text-neutral-50">{purchase.purchaseNumber}</Text>
      </View>

      <Card className="mb-4">
        <View className="flex-row items-center justify-between mb-3">
          <Text className="text-neutral-500 dark:text-neutral-400">{format(purchase.createdAt, 'dd MMM yyyy, h:mm a')}</Text>
          <Badge variant={purchase.status === 'received' ? 'success' : purchase.status === 'partial' ? 'warning' : 'danger'}>
            <Text className="capitalize text-xs font-semibold">{purchase.status}</Text>
          </Badge>
        </View>
        <Text className="font-semibold text-neutral-900 dark:text-neutral-50">{purchase.supplierName}</Text>
        <Text className="text-neutral-500 dark:text-neutral-400 text-xs capitalize">{purchase.paymentMethod}</Text>
      </Card>

      <Card className="mb-4">
        {purchase.items.map((item, idx) => (
          <View
            key={item.id}
            className={
              idx < purchase.items.length - 1
                ? 'flex-row items-center justify-between py-2 border-b border-border dark:border-border-dark'
                : 'flex-row items-center justify-between py-2'
            }
          >
            <View className="flex-1">
              <Text className="font-medium text-neutral-900 dark:text-neutral-50" numberOfLines={1}>{item.productName}</Text>
              <Text className="text-xs text-neutral-500 dark:text-neutral-400">
                {item.quantity} {item.unit} × {formatMoney(item.unitCost, symbol)}
              </Text>
            </View>
            <Text className="font-medium text-neutral-900 dark:text-neutral-50">{formatMoney(item.total, symbol)}</Text>
          </View>
        ))}
      </Card>

      <Card className="mb-4">
        <SummaryRow label="Subtotal" value={formatMoney(purchase.subtotal, symbol)} />
        {purchase.discountAmount > 0 && (
          <SummaryRow label="Discount" value={`-${formatMoney(purchase.discountAmount, symbol)}`} />
        )}
        {purchase.taxAmount > 0 && <SummaryRow label="Tax" value={formatMoney(purchase.taxAmount, symbol)} />}
        <View className="h-px bg-border dark:bg-border-dark my-2" />
        <SummaryRow label="Total" value={formatMoney(purchase.total, symbol)} bold />
        <SummaryRow label="Paid" value={formatMoney(purchase.amountPaid, symbol)} />
      </Card>

      <Button variant="outline" className="mb-6" onPress={() => setShowPrintSheet(true)}>
        <View className="flex-row items-center gap-2">
          <Printer size={16} color={isDark ? '#60a5fa' : '#2563eb'} />
          <Text className="text-neutral-900 dark:text-neutral-50 font-semibold">Print / Share Receipt</Text>
        </View>
      </Button>

      <PrintActionSheet
        visible={showPrintSheet}
        onClose={() => setShowPrintSheet(false)}
        printing={printReceipt.isPending}
        sharingPdf={sharePdf.isPending}
        onPrintThermal={async () => {
          await printReceipt.mutateAsync(purchase);
          setShowPrintSheet(false);
        }}
        onSharePDF={async () => {
          await sharePdf.mutateAsync(purchase);
          setShowPrintSheet(false);
        }}
      />
    </ScrollScreen>
  );
}

function SummaryRow({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <View className="flex-row items-center justify-between py-1">
      <Text className={bold ? 'font-semibold text-base text-neutral-900 dark:text-neutral-50' : 'text-neutral-500 dark:text-neutral-400'}>{label}</Text>
      <Text className={bold ? 'font-bold text-lg text-neutral-900 dark:text-neutral-50' : 'font-medium text-neutral-900 dark:text-neutral-50'}>{value}</Text>
    </View>
  );
}
