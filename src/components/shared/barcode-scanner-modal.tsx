import * as React from 'react';
import { useState, useEffect } from 'react';
import { Modal, View, Pressable } from 'react-native';
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { X, QrCode as QrIcon } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { useTranslation } from '@/lib/i18n';

export function BarcodeScannerModal({
  visible,
  onClose,
  onScanned,
  mode = 'barcode',
  title,
}: {
  visible: boolean;
  onClose: () => void;
  onScanned: (code: string) => void;
  mode?: 'qr' | 'barcode';
  title?: string;
}) {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const { t } = useTranslation();

  // Proactively request camera permission when modal becomes visible
  useEffect(() => {
    if (visible && (!permission || !permission.granted)) {
      requestPermission().catch(() => {});
    }
  }, [visible, permission, requestPermission]);

  function handleScan(result: BarcodeScanningResult) {
    if (scanned || !result.data) return;
    setScanned(true);

    try {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {}

    onScanned(result.data);
    onClose();
    setTimeout(() => setScanned(false), 800);
  }

  const isQrMode = mode === 'qr';

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 bg-black">
        <View className="flex-row items-center justify-between px-5 pt-14 pb-3 z-10">
          <View className="flex-row items-center gap-2">
            {isQrMode && <Icon as={QrIcon} size={20} className="text-white" />}
            <Text className="text-white text-lg font-bold">
              {title || (isQrMode ? t('trial.scanPairingQr') : t('common.scanBarcode'))}
            </Text>
          </View>
          <Pressable
            onPress={onClose}
            className="w-9 h-9 rounded-full bg-white/20 items-center justify-center active:scale-90"
          >
            <Icon as={X} size={20} className="text-white" />
          </Pressable>
        </View>

        {!permission?.granted ? (
          <View className="flex-1 items-center justify-center px-8">
            <Text className="text-white text-center mb-4 leading-relaxed">
              {t('common.cameraAccessNeeded')}
            </Text>
            <Button onPress={requestPermission} className="rounded-xl px-6 bg-primary">
              <Text className="font-bold text-primary-foreground">{t('common.grantCameraAccess')}</Text>
            </Button>
          </View>
        ) : (
          <View className="flex-1">
            <CameraView
              style={{ flex: 1 }}
              facing="back"
              barcodeScannerSettings={{
                barcodeTypes: isQrMode
                  ? ['qr']
                  : ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'code39', 'qr'],
              }}
              onBarcodeScanned={scanned ? undefined : handleScan}
            />

            {/* Viewfinder Reticle Overlay */}
            <View pointerEvents="none" className="absolute inset-0 items-center justify-center">
              {isQrMode ? (
                <View className="h-64 w-64 rounded-3xl border-2 border-emerald-400 bg-emerald-400/5 items-center justify-center shadow-lg">
                  <View className="absolute top-2 left-2 w-6 h-6 border-t-4 border-l-4 border-emerald-400 rounded-tl-lg" />
                  <View className="absolute top-2 right-2 w-6 h-6 border-t-4 border-r-4 border-emerald-400 rounded-tr-lg" />
                  <View className="absolute bottom-2 left-2 w-6 h-6 border-b-4 border-l-4 border-emerald-400 rounded-bl-lg" />
                  <View className="absolute bottom-2 right-2 w-6 h-6 border-b-4 border-r-4 border-emerald-400 rounded-br-lg" />
                </View>
              ) : (
                <View className="h-48 w-72 rounded-2xl border-2 border-white/80" />
              )}
            </View>

            <View pointerEvents="none" className="absolute bottom-12 left-0 right-0 items-center px-6">
              <View className="bg-black/60 px-4 py-2 rounded-full border border-white/10">
                <Text className="text-white text-xs font-semibold text-center">
                  {t('common.alignBarcode')}
                </Text>
              </View>
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}
