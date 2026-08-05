import * as React from 'react';
import { useState } from 'react';
import { View, Pressable } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { ChevronLeft, Printer, CheckCircle2, Factory, Package, Trash2 } from 'lucide-react-native';
import { ScrollScreen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { AlertModal } from '@/components/shared/alert-modal';
import { PrintActionSheet } from '@/components/shared/print-action-sheet';
import { usePurchase, useVoidPurchase } from '@/hooks/usePurchases';
import { usePrintPurchaseReceipt, useSharePurchasePDF, useViewPurchasePDF } from '@/hooks/usePrinting';
import { useSettings } from '@/hooks/useSettings';
import { useTranslation } from '@/lib/i18n';
import { formatReceivingStatusBadgeText } from '@/components/purchases/purchase-summary';
import { formatMoney } from '@/lib/currency';
import { format } from 'date-fns';
import { PageHeader } from '@/components/shared/page-header';
import { Badge } from '@/components/ui/badge';

export default function PurchaseDetail() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: purchase, isLoading } = usePurchase(id);
  const { data: settings } = useSettings();
  const symbol = settings?.currency_symbol ?? '₹';
  const [showPrintSheet, setShowPrintSheet] = useState(false);
  const [showVoidModal, setShowVoidModal] = useState(false);
  const printReceipt = usePrintPurchaseReceipt();
  const sharePdf = useSharePurchasePDF();
  const viewPdf = useViewPurchasePDF();
  const voidPurchase = useVoidPurchase();

  if (isLoading || !purchase) {
    return (
      <ScrollScreen>
        <Text className="text-muted-foreground text-center mt-10">{t('purchases.loadingDetails')}</Text>
      </ScrollScreen>
    );
  }

  const isVoided = purchase.status === 'voided';
  const isReceived = purchase.status === 'received';
  const isPartial = purchase.status === 'partial';

  async function handleVoid() {
    await voidPurchase.mutateAsync(purchase!.id);
    setShowVoidModal(false);
    router.replace('/more/purchases');
  }

  const paymentMethodLabel =
    purchase.paymentMethod === 'cash'
      ? t('sales.cash')
      : purchase.paymentMethod === 'card'
        ? t('sales.card')
        : purchase.paymentMethod === 'transfer'
          ? t('purchases.transfer')
          : t('sales.credit');

  return (
    <ScrollScreen contentContainerClassName="px-4 pt-2 pb-8">
      <PageHeader
        title={purchase.purchaseNumber}
        subtitle={`${purchase.supplierName} · ${format(purchase.createdAt, 'dd MMM yyyy')}`}
        showBack
        align="center"
        onBack={() => router.navigate('/(tabs)/more/purchases')}
        rightElement={
          <Badge variant={isReceived ? 'success' : isPartial ? 'warning' : 'danger'}>
            <Text className="capitalize text-xs font-bold">{formatReceivingStatusBadgeText(purchase.status, t)}</Text>
          </Badge>
        }
        className="px-0 pb-3"
      />

      {/* Hero Overview Card */}
      <Card className="my-4 rounded-3xl border border-border bg-card p-5 shadow-sm">
        <View className="flex-row items-center justify-between mb-3">
          <View className="flex-row items-center gap-3">
            <View className="h-10 w-10 rounded-xl bg-primary/10 items-center justify-center">
              <Icon as={Factory} size={20} className="text-primary" />
            </View>
            <View>
              <Text className="font-bold text-base text-foreground">{purchase.supplierName}</Text>
              <Text className="text-xs font-medium text-muted-foreground">
                {format(purchase.createdAt, 'dd MMM yyyy, h:mm a')}
              </Text>
            </View>
          </View>
          <Badge variant={isReceived ? 'success' : isPartial ? 'warning' : 'danger'}>
            <Text className="text-xs font-bold">{formatReceivingStatusBadgeText(purchase.status, t)}</Text>
          </Badge>
        </View>

        <View className="flex-row items-center justify-between pt-3 border-t border-border">
          <Text className="text-xs font-medium text-muted-foreground">{t('purchases.paymentSettlement')}</Text>
          <Text className="text-xs font-bold text-foreground capitalize">
            {paymentMethodLabel}
          </Text>
        </View>
      </Card>

      {/* Stock Impact Banner */}
      {isReceived && (
        <View className="rounded-2xl px-4 py-3 mb-4 flex-row items-center gap-2 bg-primary/10 border border-primary/20">
          <Icon as={CheckCircle2} size={18} className="text-primary" />
          <Text className="text-xs font-bold text-primary ">
            {t('purchases.stockUpdatedBanner', { count: purchase.items.length })}
          </Text>
        </View>
      )}

      {/* Itemized Line Items */}
      <Text className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 px-1">
        {t('purchases.receivedInventoryItems', { count: purchase.items.length })}
      </Text>
      <Card className="mb-4 rounded-3xl p-4 border border-border bg-card">
        {purchase.items.map((item, idx) => (
          <View
            key={item.id}
            className={
              idx < purchase.items.length - 1
                ? 'flex-row items-center justify-between py-2.5 border-b border-border'
                : 'flex-row items-center justify-between py-2.5'
            }
          >
            <View className="flex-row items-center gap-2.5 flex-1 pr-2">
              <Icon as={Package} size={16} className="text-muted-foreground" />
              <View className="flex-1">
                <Text className="font-bold text-sm text-foreground" numberOfLines={1}>
                  {item.productName}
                </Text>
                <Text className="text-xs font-medium text-muted-foreground">
                  {item.quantity} {item.unit} × {formatMoney(item.unitCost, symbol)}
                </Text>
              </View>
            </View>
            <Text className="font-extrabold text-sm text-foreground">
              {formatMoney(item.total, symbol)}
            </Text>
          </View>
        ))}
      </Card>

      {/* Financial Totals Breakdown */}
      <Card className="mb-6 rounded-3xl p-4 border border-border bg-card">
        <SummaryRow label={t('common.subtotal')} value={formatMoney(purchase.subtotal, symbol)} />
        {purchase.discountAmount > 0 && (
          <SummaryRow label={t('pos.discount')} value={`-${formatMoney(purchase.discountAmount, symbol)}`} />
        )}
        {purchase.taxAmount > 0 && <SummaryRow label={t('purchases.tax')} value={formatMoney(purchase.taxAmount, symbol)} />}
        <View className="h-px bg-border my-2" />
        <SummaryRow label={t('purchases.totalSpend')} value={formatMoney(purchase.total, symbol)} bold />
        <SummaryRow label={t('purchases.amountPaid')} value={formatMoney(purchase.amountPaid, symbol)} />
      </Card>

      {/* Voided Banner */}
      {isVoided && (
        <View className="rounded-2xl px-4 py-3 mb-4 flex-row items-center gap-2 bg-muted border border-border">
          <Icon as={Trash2} size={16} className="text-muted-foreground" />
          <Text className="text-xs font-bold text-muted-foreground">
            {t('purchases.voidedBanner')}
          </Text>
        </View>
      )}

      {/* Action Buttons Row */}
      <View className="flex-row items-center gap-3 mb-8">
        <Button
          variant="outline"
          className="flex-1 min-h-[60px] py-2 rounded-2xl border-border bg-card"
          onPress={() => setShowPrintSheet(true)}
        >
          <View className="flex-row items-center justify-center gap-2">
            <Icon as={Printer} size={16} className="text-foreground" />
            <Text className="text-sm font-bold text-foreground text-center" numberOfLines={2}>
              {t('purchases.printOrShare')}
            </Text>
          </View>
        </Button>

        {!isVoided && (
          <Button
            variant="outline"
            onPress={() => setShowVoidModal(true)}
            loading={voidPurchase.isPending}
            className="flex-1 min-h-[60px] py-2 rounded-2xl border-destructive/30 bg-destructive/10"
          >
            <View className="flex-row items-center justify-center gap-2">
              <Icon as={Trash2} size={16} className="text-destructive" />
              <Text className="text-sm font-bold text-destructive text-center" numberOfLines={2}>{t('purchases.voidOrder')}</Text>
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
          await printReceipt.mutateAsync(purchase);
          setShowPrintSheet(false);
        }}
        onViewPDF={async () => {
          await viewPdf.mutateAsync(purchase);
          setShowPrintSheet(false);
        }}
        onSharePDF={async () => {
          await sharePdf.mutateAsync(purchase);
          setShowPrintSheet(false);
        }}
      />

      {/* Void Confirmation Modal */}
      <AlertModal
        visible={showVoidModal}
        title={t('purchases.voidModalTitle')}
        message={t('purchases.voidModalMessage')}
        type="danger"
        confirmText={t('purchases.void')}
        cancelText={t('common.cancel')}
        onConfirm={handleVoid}
        onCancel={() => setShowVoidModal(false)}
      />
    </ScrollScreen>
  );
}

function SummaryRow({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <View className="flex-row items-center justify-between py-1.5">
      <Text
        className={
          bold
            ? 'font-bold text-sm text-foreground'
            : 'text-xs font-medium text-muted-foreground'
        }
      >
        {label}
      </Text>
      <Text
        className={
          bold
            ? 'font-extrabold text-base text-primary'
            : 'text-xs font-semibold text-foreground'
        }
      >
        {value}
      </Text>
    </View>
  );
}
