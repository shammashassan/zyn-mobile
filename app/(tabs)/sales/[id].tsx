import * as React from 'react';
import { useState } from 'react';
import { View, Pressable, Alert } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { ChevronLeft, Printer, Wallet, Undo2 } from 'lucide-react-native';
import { ScrollScreen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PrintActionSheet } from '@/components/shared/print-action-sheet';
import { RecordPaymentModal } from '@/components/shared/record-payment-modal';
import { useSale, useRecordPayment, useRefundSale } from '@/hooks/useSales';
import { usePrintSaleReceipt, useShareSalePDF } from '@/hooks/usePrinting';
import { useSettings } from '@/hooks/useSettings';
import { formatMoney } from '@/lib/currency';
import { format } from 'date-fns';

export default function SaleDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: sale, isLoading } = useSale(id);
  const { data: settings } = useSettings();
  const symbol = settings?.currency_symbol ?? '₹';
  const [showPrintSheet, setShowPrintSheet] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const printReceipt = usePrintSaleReceipt();
  const sharePdf = useShareSalePDF();
  const recordPayment = useRecordPayment();
  const refundSale = useRefundSale();

  if (isLoading || !sale) {
    return (
      <ScrollScreen>
        <Text className="text-neutral-500 text-center mt-10">Loading…</Text>
      </ScrollScreen>
    );
  }

  const outstanding = sale.total - sale.amountPaid;
  const canRecordPayment = sale.type === 'b2b' && sale.status === 'credit' && outstanding > 0;
  const canRefund = sale.status !== 'refunded';

  function confirmRefund() {
    Alert.alert(
      'Refund this sale?',
      'Stock will be added back for every item and this sale will be marked refunded. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Refund',
          style: 'destructive',
          onPress: () => refundSale.mutate(sale!.id),
        },
      ],
    );
  }

  return (
    <ScrollScreen>
      <View className="flex-row items-center px-0 pt-2 pb-4">
        <Pressable onPress={() => router.back()} className="p-2 -ml-2">
          <ChevronLeft size={22} color="#0f172a" />
        </Pressable>
        <Text className="text-lg font-semibold ml-1">{sale.saleNumber}</Text>
      </View>

      <Card className="mb-4">
        <View className="flex-row items-center justify-between mb-3">
          <Text className="text-neutral-500">{format(sale.createdAt, 'dd MMM yyyy, h:mm a')}</Text>
          <Badge variant={sale.status === 'completed' ? 'success' : sale.status === 'credit' ? 'warning' : 'danger'}>
            <Text className="capitalize">{sale.status}</Text>
          </Badge>
        </View>
        <Text className="font-semibold">{sale.customerName}</Text>
        <Text className="text-neutral-500 text-xs capitalize">{sale.type} sale · {sale.paymentMethod}</Text>
      </Card>

      <Card className="mb-4">
        {sale.items.map((item, idx) => (
          <View
            key={item.id}
            className={
              idx < sale.items.length - 1
                ? 'flex-row items-center justify-between py-2 border-b border-border dark:border-border-dark'
                : 'flex-row items-center justify-between py-2'
            }
          >
            <View className="flex-1">
              <Text numberOfLines={1}>{item.productName}</Text>
              <Text className="text-xs text-neutral-500">
                {item.quantity} {item.unit} × {formatMoney(item.unitPrice, symbol)}
              </Text>
            </View>
            <Text className="font-medium">{formatMoney(item.total, symbol)}</Text>
          </View>
        ))}
      </Card>

      <Card className="mb-4">
        <SummaryRow label="Subtotal" value={formatMoney(sale.subtotal, symbol)} />
        {sale.discountAmount > 0 && (
          <SummaryRow label="Discount" value={`-${formatMoney(sale.discountAmount, symbol)}`} />
        )}
        {sale.taxAmount > 0 && <SummaryRow label={`Tax (${sale.taxRate}%)`} value={formatMoney(sale.taxAmount, symbol)} />}
        <View className="h-px bg-border dark:bg-border-dark my-2" />
        <SummaryRow label="Total" value={formatMoney(sale.total, symbol)} bold />
        <SummaryRow label="Received" value={formatMoney(sale.amountPaid, symbol)} />
        {sale.changeAmount > 0 && <SummaryRow label="Change" value={formatMoney(sale.changeAmount, symbol)} />}
        {outstanding > 0 && sale.type === 'b2b' && (
          <SummaryRow label="Outstanding" value={formatMoney(outstanding, symbol)} bold />
        )}
      </Card>

      {canRecordPayment && (
        <Button className="mb-3" onPress={() => setShowPayment(true)}>
          <View className="flex-row items-center gap-2">
            <Wallet size={16} color="#fff" />
            <Text>Record Payment</Text>
          </View>
        </Button>
      )}

      <Button variant="outline" className="mb-3" onPress={() => setShowPrintSheet(true)}>
        <View className="flex-row items-center gap-2">
          <Printer size={16} color="#0f172a" />
          <Text>Print / Share Receipt</Text>
        </View>
      </Button>

      {canRefund && (
        <Button variant="outline" className="mb-6" onPress={confirmRefund} loading={refundSale.isPending}>
          <View className="flex-row items-center gap-2">
            <Undo2 size={16} color="#dc2626" />
            <Text className="text-danger">Refund</Text>
          </View>
        </Button>
      )}

      <PrintActionSheet
        visible={showPrintSheet}
        onClose={() => setShowPrintSheet(false)}
        printing={printReceipt.isPending}
        sharingPdf={sharePdf.isPending}
        allowPdf={sale.type === 'b2b'}
        onPrintThermal={async () => {
          await printReceipt.mutateAsync(sale);
          setShowPrintSheet(false);
        }}
        onSharePDF={async () => {
          await sharePdf.mutateAsync(sale);
          setShowPrintSheet(false);
        }}
      />

      {canRecordPayment && (
        <RecordPaymentModal
          visible={showPayment}
          onClose={() => setShowPayment(false)}
          currencySymbol={symbol}
          submitting={recordPayment.isPending}
          onSubmit={async (amount, method) => {
            await recordPayment.mutateAsync({ saleId: sale.id, amount, method });
            setShowPayment(false);
          }}
        />
      )}
    </ScrollScreen>
  );
}

function SummaryRow({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <View className="flex-row items-center justify-between py-1">
      <Text className={bold ? 'font-semibold text-base' : 'text-neutral-500'}>{label}</Text>
      <Text className={bold ? 'font-bold text-lg' : 'font-medium'}>{value}</Text>
    </View>
  );
}
