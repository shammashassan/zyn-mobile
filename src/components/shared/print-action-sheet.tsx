import * as React from 'react';
import { Modal, View, Pressable } from 'react-native';
import { Printer, FileText, X } from 'lucide-react-native';
import { Text } from '@/components/ui/text';
import { usePrinterConnected } from '@/hooks/usePrinting';
import { router } from 'expo-router';

export function PrintActionSheet({
  visible,
  onClose,
  onPrintThermal,
  onSharePDF,
  printing,
  sharingPdf,
  allowPdf = true,
}: {
  visible: boolean;
  onClose: () => void;
  onPrintThermal: () => void;
  onSharePDF: () => void;
  printing?: boolean;
  sharingPdf?: boolean;
  allowPdf?: boolean;
}) {
  const { data: connected } = usePrinterConnected();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable className="flex-1 bg-black/40 justify-end" onPress={onClose}>
        <Pressable className="bg-white dark:bg-surface-dark rounded-t-3xl overflow-hidden" onPress={(e) => e.stopPropagation()}>
          <View className="flex-row items-center justify-between px-5 pt-5 pb-3 border-b border-border dark:border-border-dark">
            <Text className="text-lg font-semibold">🖨 Print / Share</Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <X size={20} color="#64748b" />
            </Pressable>
          </View>

          <Pressable
            onPress={onPrintThermal}
            disabled={!connected || printing}
            className="flex-row items-center gap-3 px-5 py-4 border-b border-border dark:border-border-dark disabled:opacity-40"
          >
            <Printer size={20} color="#2563eb" />
            <View className="flex-1">
              <Text className="font-medium">{connected ? 'Thermal Print' : 'No printer connected'}</Text>
              <Text className="text-neutral-500 text-xs">
                {connected ? 'Print to Bluetooth printer' : 'Set up printer in Settings'}
              </Text>
            </View>
          </Pressable>

          {allowPdf && (
            <Pressable
              onPress={onSharePDF}
              disabled={sharingPdf}
              className="flex-row items-center gap-3 px-5 py-4 border-b border-border dark:border-border-dark"
            >
              <FileText size={20} color="#2563eb" />
              <View className="flex-1">
                <Text className="font-medium">Save / Share as PDF</Text>
                <Text className="text-neutral-500 text-xs">WhatsApp, Email, Files</Text>
              </View>
            </Pressable>
          )}

          {!connected && (
            <Pressable
              onPress={() => {
                onClose();
                router.push('/settings/printer');
              }}
              className="px-5 py-3"
            >
              <Text className="text-primary text-sm font-medium text-center">Set up printer →</Text>
            </Pressable>
          )}

          <Pressable onPress={onClose} className="px-5 py-4">
            <Text className="text-center text-neutral-500">Skip</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
