import * as React from 'react';
import { useState } from 'react';
import { View, Pressable } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { ChevronLeft, Printer, Wallet, Undo2 } from 'lucide-react-native';
import { ScrollScreen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { PrintActionSheet } from '@/components/shared/print-action-sheet';
import { RecordPaymentModal } from '@/components/shared/record-payment-modal';
import { AlertModal } from '@/components/shared/alert-modal';
import { useSale, useRecordPayment, useRefundSale } from '@/hooks/useSales';
import { usePrintSaleReceipt, useShareSalePDF, useViewSalePDF } from '@/hooks/usePrinting';
import { useSettings } from '@/hooks/useSettings';
import { formatMoney } from '@/lib/currency';
import { format } from 'date-fns';

import { useTranslation } from '@/lib/i18n';
import { useRoleStore } from '@/stores/roleStore';
import { OwnerPinModal } from '@/components/shared/owner-pin-modal';

import { PageHeader } from '@/components/shared/page-header';

export default function SaleDetail() {
  const { t } = useTranslation();
  const { isCashierMode, isOwnerUnlocked } = useRoleStore();
  const isRestricted = isCashierMode && !isOwnerUnlocked;
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: sale, isLoading } = useSale(id);
  const { data: settings } = useSettings();
  const symbol = settings?.currency_symbol ?? '₹';
  const [showPrintSheet, setShowPrintSheet] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [showRefundModal, setShowRefundModal] = useState(false);
  const [pinModalVisible, setPinModalVisible] = useState(false);
  const printReceipt = usePrintSaleReceipt();
  const sharePdf = useShareSalePDF();
  const viewPdf = useViewSalePDF();
  const recordPayment = useRecordPayment();
  const refundSale = useRefundSale();

  if (isLoading || !sale) {
    return (
      <ScrollScreen>
        <Text className="text-muted-foreground text-center mt-10">{t('general.loading')}</Text>
      </ScrollScreen>
    );
  }

  const outstanding = sale.total - sale.amountPaid;
  const canRecordPayment = sale.type === 'b2b' && sale.status === 'credit' && outstanding > 0;
  const canRefund = sale.status !== 'refunded';

  async function handleRefund() {
    await refundSale.mutateAsync(sale!.id);
    setShowRefundModal(false);
  }

  const paymentMethodLabel =
    sale.paymentMethod === 'cash'
      ? t('sales.cash')
      : sale.paymentMethod === 'card'
      ? t('sales.card')
      : sale.paymentMethod === 'credit'
      ? t('sales.credit')
      : sale.paymentMethod === 'transfer'
      ? t('sales.transfer')
      : sale.paymentMethod;

  const saleTypeLabel = sale.type === 'b2b' ? t('sales.b2b') : t('sales.walkin');

  const statusLabel =
    sale.status === 'completed'
      ? t('sales.statusCompleted')
      : sale.status === 'credit'
      ? t('sales.statusCredit')
      : t('sales.statusRefunded');

  return (
    <ScrollScreen>
      <PageHeader
        title={sale.saleNumber}
        subtitle={`${format(sale.createdAt, 'dd MMM yyyy')} · ${saleTypeLabel}`}
        showBack
        align="center"
        rightElement={
          <Badge variant={sale.status === 'completed' ? 'success' : sale.status === 'credit' ? 'warning' : 'danger'}>
            <Text className="capitalize text-xs font-bold">{statusLabel}</Text>
          </Badge>
        }
        className="px-0 pb-3"
      />

      <Card className="mb-5 rounded-3xl border-0 bg-primary p-5">
        <Text className="text-[11px] font-bold uppercase tracking-[1.5px] text-primary-foreground/80">{t('sales.saleSummary')}</Text>
        <Text className="mt-2 text-4xl font-bold tracking-tight text-primary-foreground">{formatMoney(sale.total, symbol)}</Text>
        <View className="mt-5 flex-row items-end justify-between">
          <View className="flex-1 pr-2">
            <Text className="font-bold text-primary-foreground">
              {sale.customerName === 'Walk-in' ? t('sales.walkInCustomer') : sale.customerName}
            </Text>
            <Text className="mt-1 text-xs capitalize text-primary-foreground/80">
              {saleTypeLabel} {t('sales.sale')} · {paymentMethodLabel}
            </Text>
          </View>
          <Text className="text-right text-xs text-primary-foreground/80">{format(sale.createdAt, 'dd MMM yyyy, h:mm a')}</Text>
        </View>
      </Card>

      <Text className="mb-3 text-[11px] font-bold uppercase tracking-[1.5px] text-muted-foreground">{t('sales.lineItems')}</Text>
      <Card className="mb-4">
        {sale.items.map((item, idx) => (
          <View
            key={item.id}
            className={
              idx < sale.items.length - 1
                ? 'flex-row items-center justify-between py-2 border-b border-border'
                : 'flex-row items-center justify-between py-2'
            }
          >
            <View className="flex-1">
              <Text className="font-medium text-foreground" numberOfLines={1}>{item.productName}</Text>
              <Text className="text-xs text-muted-foreground">
                {item.quantity} {item.unit} × {formatMoney(item.unitPrice, symbol)}
              </Text>
            </View>
            <Text className="font-medium text-foreground">{formatMoney(item.total, symbol)}</Text>
          </View>
        ))}
      </Card>

      <Text className="mb-3 mt-3 text-[11px] font-bold uppercase tracking-[1.5px] text-muted-foreground">{t('sales.paymentTimeline')}</Text>
      <Card className="mb-5 rounded-3xl">
        <SummaryRow label={t('common.subtotal')} value={formatMoney(sale.subtotal, symbol)} />
        {sale.discountAmount > 0 && (
          <SummaryRow label={t('pos.discount')} value={`-${formatMoney(sale.discountAmount, symbol)}`} />
        )}
        {sale.taxAmount > 0 && <SummaryRow label={t('sales.taxWithRate', { rate: sale.taxRate })} value={formatMoney(sale.taxAmount, symbol)} />}
        <View className="h-px bg-border my-2" />
        <SummaryRow label={t('common.total')} value={formatMoney(sale.total, symbol)} bold />
        <SummaryRow label={t('sales.received')} value={formatMoney(sale.amountPaid, symbol)} />
        {sale.changeAmount > 0 && <SummaryRow label={t('sales.change')} value={formatMoney(sale.changeAmount, symbol)} />}
        {outstanding > 0 && sale.type === 'b2b' && (
          <SummaryRow label={t('sales.outstanding')} value={formatMoney(outstanding, symbol)} bold />
        )}
      </Card>

      <Text className="mb-3 mt-2 text-[11px] font-bold uppercase tracking-[1.5px] text-muted-foreground">{t('sales.receiptActions')}</Text>

      {canRecordPayment && (
        <Button className="mb-3 h-12 rounded-2xl" onPress={() => setShowPayment(true)}>
          <View className="flex-row items-center gap-2">
            <Icon as={Wallet} size={16} className="text-primary-foreground" />
            <Text className="font-semibold text-primary-foreground">{t('sales.recordPayment')}</Text>
          </View>
        </Button>
      )}

      {/* Side-by-Side Action Buttons */}
      <View className="flex-row items-center gap-3 mb-8">
        <Button
          variant="outline"
          className="flex-1 min-h-[60px] py-2 rounded-2xl border-border"
          onPress={() => setShowPrintSheet(true)}
        >
          <View className="flex-row items-center justify-center gap-2">
            <Icon as={Printer} size={16} className="text-foreground" />
            <Text className="text-sm font-bold text-foreground text-center flex-shrink" numberOfLines={2}>
              {t('sales.printOrShare')}
            </Text>
          </View>
        </Button>

        {canRefund && (
          <Button
            variant="outline"
            onPress={() => {
              if (isRestricted) {
                setPinModalVisible(true);
              } else {
                setShowRefundModal(true);
              }
            }}
            loading={refundSale.isPending}
            className="flex-1 min-h-[60px] py-2 rounded-2xl border-destructive/20 bg-destructive/10"
          >
            <View className="flex-row items-center justify-center gap-2">
              <Icon as={Undo2} size={16} className="text-destructive" />
              <Text className="text-sm font-bold text-destructive text-center flex-shrink" numberOfLines={2}>{t('sales.refundSale')}</Text>
            </View>
          </Button>
        )}
      </View>

      <PrintActionSheet
        visible={showPrintSheet}
        onClose={() => setShowPrintSheet(false)}
        printing={printReceipt.isPending}
        viewingPdf={viewPdf.isPending}
        sharingPdf={sharePdf.isPending}
        allowPdf={true}
        onPrintThermal={async () => {
          await printReceipt.mutateAsync(sale);
          setShowPrintSheet(false);
        }}
        onViewPDF={async () => {
          await viewPdf.mutateAsync(sale);
          setShowPrintSheet(false);
        }}
        onSharePDF={async () => {
          await sharePdf.mutateAsync(sale);
          setShowPrintSheet(false);
        }}
      />

      <AlertModal
        visible={showRefundModal}
        title={t('sales.refundModalTitle')}
        message={t('sales.refundModalMessage')}
        type="danger"
        confirmText={t('sales.refund')}
        cancelText={t('common.cancel')}
        onConfirm={handleRefund}
        onCancel={() => setShowRefundModal(false)}
      />

      <OwnerPinModal
        visible={pinModalVisible}
        onClose={() => setPinModalVisible(false)}
        onSuccess={() => {
          setPinModalVisible(false);
          setShowRefundModal(true);
        }}
        title={t('settings.cashierMode')}
        subtitle={t('settings.cashierModeSub')}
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
      <Text className={bold ? 'font-semibold text-base text-foreground' : 'text-muted-foreground'}>{label}</Text>
      <Text className={bold ? 'font-bold text-lg text-foreground' : 'font-medium text-foreground'}>{value}</Text>
    </View>
  );
}
