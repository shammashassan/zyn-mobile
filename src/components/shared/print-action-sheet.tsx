import * as React from 'react';
import { useState } from 'react';
import { Modal, View, Pressable } from 'react-native';
import { Printer, FileText, X, AlertCircle, Eye } from 'lucide-react-native';
import { Text } from '@/components/ui/text';
import { Icon } from '@/components/ui/icon';
import { usePrinterConnected } from '@/hooks/usePrinting';
import { router } from 'expo-router';
import { useTranslation } from '@/lib/i18n';

export function PrintActionSheet({
  visible,
  onClose,
  onPrintThermal,
  onViewPDF,
  onSharePDF,
  printing,
  viewingPdf,
  sharingPdf,
  allowPdf = true,
}: {
  visible: boolean;
  onClose: () => void;
  onPrintThermal: () => void | Promise<void>;
  onViewPDF?: () => void | Promise<void>;
  onSharePDF: () => void | Promise<void>;
  printing?: boolean;
  viewingPdf?: boolean;
  sharingPdf?: boolean;
  allowPdf?: boolean;
}) {
  const { t } = useTranslation();
  const { data: connected } = usePrinterConnected();
  const [printError, setPrintError] = useState<string | null>(null);

  // Clear error when sheet opens/closes
  React.useEffect(() => {
    // eslint-disable-next-line
    if (!visible) setPrintError(null);
  }, [visible]);

  async function handlePrintThermal() {
    setPrintError(null);
    try {
      await onPrintThermal();
    } catch (err: any) {
      // Extract the friendly message thrown by thermal-printer.ts
      const msg: string = err?.message || 'Could not reach the printer. Check Bluetooth and try again.';
      // Bluetooth connection failure — show inline, don't close sheet
      setPrintError(msg);
    }
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable className="flex-1 bg-black/60 justify-end" onPress={onClose}>
        <Pressable className="bg-card rounded-t-3xl overflow-hidden shadow-2xl pb-6" onPress={(e) => e.stopPropagation()}>
          <View className="items-center pt-3 pb-1">
            <View className="w-10 h-1.5 rounded-full bg-muted" />
          </View>
          <View className="flex-row items-center justify-between px-5 py-3 border-b border-border">
            <View className="flex-row items-center gap-2">
              <Icon as={Printer} size={20} className="text-primary" />
              <Text className="text-lg font-bold text-foreground">{t('printer.printShare')}</Text>
            </View>
            <Pressable onPress={onClose} hitSlop={8} className="p-1 rounded-full active:bg-muted">
              <Icon as={X} size={20} className="text-muted-foreground" />
            </Pressable>
          </View>

          {/* Inline printer error banner */}
          {printError && (
            <View className="mx-4 mt-3 flex-row items-start gap-2.5 rounded-2xl bg-destructive/10 border border-destructive/20 px-4 py-3">
              <Icon as={AlertCircle} size={16} className="text-destructive mt-0.5 shrink-0" />
              <Text className="text-xs font-medium text-destructive flex-1 leading-5">
                {printError}
              </Text>
            </View>
          )}

          <Pressable
            onPress={handlePrintThermal}
            disabled={!connected || printing}
            className="flex-row items-center gap-3 px-5 py-4 border-b border-border disabled:opacity-40 active:bg-muted"
          >
            <Icon as={Printer} size={22} className="text-primary" />
            <View className="flex-1">
              <Text className="font-semibold text-base text-foreground">{connected ? t('printer.thermalPrint') : t('printer.noPrinterConnected')}</Text>
              <Text className="text-muted-foreground text-xs mt-0.5">
                {connected ? t('printer.printToBluetooth') : t('printer.setUpPrinterInSettings')}
              </Text>
            </View>
          </Pressable>

          {allowPdf && onViewPDF && (
            <Pressable
              onPress={onViewPDF}
              disabled={viewingPdf}
              className="flex-row items-center gap-3 px-5 py-4 border-b border-border active:bg-muted"
            >
              <Icon as={Eye} size={22} className="text-primary" />
              <View className="flex-1">
                <Text className="font-semibold text-base text-foreground">{t('common.view') || 'View PDF'}</Text>
                <Text className="text-muted-foreground text-xs mt-0.5">Open and preview in app</Text>
              </View>
            </Pressable>
          )}

          {allowPdf && (
            <Pressable
              onPress={onSharePDF}
              disabled={sharingPdf}
              className="flex-row items-center gap-3 px-5 py-4 border-b border-border active:bg-muted"
            >
              <Icon as={FileText} size={22} className="text-primary" />
              <View className="flex-1">
                <Text className="font-semibold text-base text-foreground">{t('printer.saveShareAsPdf')}</Text>
                <Text className="text-muted-foreground text-xs mt-0.5">{t('printer.pdfSharingApps')}</Text>
              </View>
            </Pressable>
          )}

          {!connected && (
            <Pressable
              onPress={() => {
                onClose();
                router.push('/settings/printer');
              }}
              className="px-5 py-3.5"
            >
              <Text className="text-primary text-sm font-semibold text-center">{t('printer.setUpPrinterArrow')}</Text>
            </Pressable>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}
