import * as React from 'react';
import { useRef, useState } from 'react';
import { Modal, View, Pressable, ActivityIndicator } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { X, Camera as CameraIcon, Zap, ZapOff } from 'lucide-react-native';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { useTranslation } from '@/lib/i18n';

export function CameraCaptureModal({
  visible,
  onClose,
  onCaptured,
}: {
  visible: boolean;
  onClose: () => void;
  onCaptured: (uri: string) => void;
}) {
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const [capturing, setCapturing] = useState(false);
  const [enableFlash, setEnableFlash] = useState(false);
  const { t } = useTranslation();

  async function handleTakePath() {
    if (!cameraRef.current || capturing) return;
    try {
      setCapturing(true);
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.85,
      });
      if (photo?.uri) {
        onCaptured(photo.uri);
        onClose();
      }
    } catch {
      // Ignore
    } finally {
      setCapturing(false);
    }
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 bg-black">
        {/* Header */}
        <View className="flex-row items-center justify-between px-4 pt-14 pb-3 z-10 bg-black/40">
          <Text className="text-white text-lg font-semibold">{t('common.capturePhoto')}</Text>
          <View className="flex-row items-center gap-3">
            {permission?.granted && (
              <Pressable
                onPress={() => setEnableFlash((prev) => !prev)}
                className="p-2 rounded-full bg-white/10"
              >
                {enableFlash ? <Icon as={Zap} size={20} className="text-warning" /> : <Icon as={ZapOff} size={20} className="text-white" />}
              </Pressable>
            )}
            <Pressable onPress={onClose} className="p-2 rounded-full bg-white/10">
              <Icon as={X} size={22} className="text-white" />
            </Pressable>
          </View>
        </View>

        {!permission?.granted ? (
          <View className="flex-1 items-center justify-center px-8">
            <View className="h-16 w-16 rounded-full bg-white/10 items-center justify-center mb-4">
              <Icon as={CameraIcon} size={32} className="text-primary" />
            </View>
            <Text className="text-white text-lg font-bold text-center mb-2">{t('common.cameraAccessRequired')}</Text>
            <Text className="text-muted-foreground text-sm text-center mb-6">
              {t('common.cameraAccessDescription')}
            </Text>
            <Button onPress={requestPermission} className="bg-primary px-6 h-12 rounded-2xl">
              <Text className="text-primary-foreground font-bold">{t('common.grantCameraPermission')}</Text>
            </Button>
          </View>
        ) : (
          <View className="flex-1 justify-between">
            <CameraView
              ref={cameraRef}
              style={{ flex: 1 }}
              facing="back"
              enableTorch={enableFlash}
            />

            {/* Bottom Controls Overlay */}
            <View className="absolute bottom-10 left-0 right-0 items-center justify-center">
              <Pressable
                onPress={handleTakePath}
                disabled={capturing}
                className="h-20 w-20 rounded-full border-4 border-white items-center justify-center bg-white/20 active:scale-95"
              >
                {capturing ? (
                  <ActivityIndicator size="large" className="text-white" />
                ) : (
                  <View className="h-16 w-16 rounded-full bg-white" />
                )}
              </Pressable>
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}
