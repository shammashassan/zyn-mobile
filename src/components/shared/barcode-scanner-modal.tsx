import * as React from 'react';
import { useState } from 'react';
import { Modal, View, Pressable } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { X } from 'lucide-react-native';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { useTranslation } from '@/lib/i18n';

export function BarcodeScannerModal({
  visible,
  onClose,
  onScanned,
}: {
  visible: boolean;
  onClose: () => void;
  onScanned: (code: string) => void;
}) {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const { t } = useTranslation();

  function handleScan(result: { data: string }) {
    if (scanned) return;
    setScanned(true);
    onScanned(result.data);
    onClose();
    setTimeout(() => setScanned(false), 500);
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 bg-black">
        <View className="flex-row items-center justify-between px-4 pt-14 pb-3">
          <Text className="text-white text-lg font-semibold">{t('common.scanBarcode')}</Text>
          <Pressable onPress={onClose} className="p-2">
            <Icon as={X} size={22} className="text-white" />
          </Pressable>
        </View>

        {!permission?.granted ? (
          <View className="flex-1 items-center justify-center px-8">
            <Text className="text-white text-center mb-4">
              {t('common.cameraAccessNeeded')}
            </Text>
            <Button onPress={requestPermission}>
              <Text>{t('common.grantCameraAccess')}</Text>
            </Button>
          </View>
        ) : (
          <View className="flex-1">
            <CameraView
              style={{ flex: 1 }}
              facing="back"
              barcodeScannerSettings={{
                barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'code39', 'qr'],
              }}
              onBarcodeScanned={scanned ? undefined : handleScan}
            />
            <View className="absolute inset-0 items-center justify-center">
              <View className="h-48 w-72 rounded-2xl border-2 border-white/80" />
            </View>
            <View className="absolute bottom-10 left-0 right-0 items-center">
              <Text className="text-white/80 text-sm">{t('common.alignBarcode')}</Text>
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}
