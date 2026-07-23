import * as React from 'react';
import { Modal, View, Pressable } from 'react-native';
import { useColorScheme } from 'nativewind';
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
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { data: connected } = usePrinterConnected();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable className="flex-1 bg-black/50 justify-end" onPress={onClose}>
        <Pressable className="bg-white dark:bg-surface-dark rounded-t-3xl overflow-hidden shadow-2xl" onPress={(e) => e.stopPropagation()}>
          <View className="flex-row items-center justify-between px-5 pt-5 pb-3 border-b border-border dark:border-border-dark">
            <View className="flex-row items-center gap-2">
              <Printer size={20} color={isDark ? '#60a5fa' : '#2563eb'} />
              <Text className="text-lg font-bold">Print / Share</Text>
            </View>
            <Pressable onPress={onClose} hitSlop={8} className="p-1 rounded-full active:bg-neutral-100 dark:active:bg-neutral-800">
              <X size={20} color={isDark ? '#94a3b8' : '#64748b'} />
            </Pressable>
          </View>

          <Pressable
            onPress={onPrintThermal}
            disabled={!connected || printing}
            className="flex-row items-center gap-3 px-5 py-4 border-b border-border dark:border-border-dark disabled:opacity-40 active:bg-neutral-50 dark:active:bg-neutral-800/50"
          >
            <Printer size={22} color="#2563eb" />
            <View className="flex-1">
              <Text className="font-semibold text-base">{connected ? 'Thermal Print' : 'No printer connected'}</Text>
              <Text className="text-neutral-600 dark:text-neutral-300 text-xs mt-0.5">
                {connected ? 'Print to Bluetooth printer' : 'Set up printer in Settings'}
              </Text>
            </View>
          </Pressable>

          {allowPdf && (
            <Pressable
              onPress={onSharePDF}
              disabled={sharingPdf}
              className="flex-row items-center gap-3 px-5 py-4 border-b border-border dark:border-border-dark active:bg-neutral-50 dark:active:bg-neutral-800/50"
            >
              <FileText size={22} color="#2563eb" />
              <View className="flex-1">
                <Text className="font-semibold text-base">Save / Share as PDF</Text>
                <Text className="text-neutral-600 dark:text-neutral-300 text-xs mt-0.5">WhatsApp, Email, Files</Text>
              </View>
            </Pressable>
          )}

          {!connected && (
            <Pressable
              onPress={() => {
                onClose();
                router.push('/settings/printer');
              }}
              className="px-5 py-3.5 border-b border-border dark:border-border-dark"
            >
              <Text className="text-primary dark:text-blue-400 text-sm font-semibold text-center">Set up printer →</Text>
            </Pressable>
          )}

          <Pressable onPress={onClose} className="px-5 py-4 active:bg-neutral-100 dark:active:bg-neutral-800">
            <Text className="text-center font-semibold text-neutral-700 dark:text-neutral-200">Skip</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
