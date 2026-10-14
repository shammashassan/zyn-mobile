import * as React from 'react';
import { useState } from 'react';
import { View, ScrollView, Pressable, Image, Keyboard, Linking } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { QrCode, Camera, X, CheckCircle2, Sparkles } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { PageHeader } from '@/components/shared/page-header';
import { AlertModal } from '@/components/shared/alert-modal';
import { useSettings, useUpdateSettings } from '@/hooks/useSettings';
import { SETTINGS_KEYS, type SettingsMap } from '@/repositories/settings.repo';
import { useUiStore } from '@/stores/uiStore';
import { useTranslation } from '@/lib/i18n';
import { withLockSuppression } from '@/stores/appLockStore';
import { cn } from '@/lib/utils';

const LOGO_DIR = `${FileSystem.documentDirectory ?? ''}business/`;
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

async function ensureDir(): Promise<void> {
  const info = await FileSystem.getInfoAsync(LOGO_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(LOGO_DIR, { intermediates: true });
  }
}

async function saveQrFile(sourceUri: string, mimeType?: string | null): Promise<string> {
  await ensureDir();
  let safeExt = 'jpg';
  if (mimeType) {
    const mimeExt = mimeType.split('/')[1]?.toLowerCase();
    if (mimeExt && ['jpg', 'jpeg', 'png', 'webp'].includes(mimeExt)) {
      safeExt = mimeExt === 'jpeg' ? 'jpg' : mimeExt;
    }
  } else {
    const uriExt = sourceUri.split('.').pop()?.split('?')[0]?.toLowerCase() ?? '';
    if (['jpg', 'jpeg', 'png', 'webp'].includes(uriExt)) {
      safeExt = uriExt === 'jpeg' ? 'jpg' : uriExt;
    }
  }
  const ts = Date.now();
  const destPath = `${LOGO_DIR}qr_${ts}.${safeExt}`;
  const existing = await FileSystem.readDirectoryAsync(LOGO_DIR).catch(() => [] as string[]);
  for (const f of existing) {
    if (f.startsWith('qr_')) {
      await FileSystem.deleteAsync(`${LOGO_DIR}${f}`, { idempotent: true });
    }
  }
  await FileSystem.copyAsync({ from: sourceUri, to: destPath });
  return destPath;
}

export default function PaymentQrSettingsScreen() {
  const { data: settings, isLoading } = useSettings();
  const { t } = useTranslation();

  return (
    <Screen>
      <PageHeader
        title={t('settings.paymentQr')}
        subtitle={t('settings.qrCodeSub')}
        showBack
      />
      {!isLoading && <PaymentQrForm initial={settings ?? {}} />}
    </Screen>
  );
}

function PaymentQrForm({ initial }: { initial: SettingsMap }) {
  const updateSettings = useUpdateSettings();
  const showToast = useUiStore((s) => s.showToast);
  const { t } = useTranslation();

  const [qrMode, setQrMode] = useState<'off' | 'static' | 'upi'>(
    (initial[SETTINGS_KEYS.qrCodeMode] as any) || 'off'
  );

  const rawQrImagePath = initial[SETTINGS_KEYS.qrCodeImagePath] ?? null;
  const sanitizedQrImagePath = (() => {
    if (!rawQrImagePath) return null;
    const filename = rawQrImagePath.split('/').pop() ?? '';
    return filename.startsWith('logo_') ? null : rawQrImagePath;
  })();

  const [qrImagePath, setQrImagePath] = useState<string | null>(sanitizedQrImagePath);
  const [qrUpiId, setQrUpiId] = useState(initial[SETTINGS_KEYS.qrCodeUpiId] ?? '');
  const [qrPayeeName, setQrPayeeName] = useState(initial[SETTINGS_KEYS.qrCodePayeeName] ?? '');
  const [saving, setSaving] = useState(false);
  const [permissionModalVisible, setPermissionModalVisible] = useState(false);

  const isDirty =
    qrMode !== ((initial[SETTINGS_KEYS.qrCodeMode] as any) || 'off') ||
    qrUpiId !== (initial[SETTINGS_KEYS.qrCodeUpiId] ?? '') ||
    qrPayeeName !== (initial[SETTINGS_KEYS.qrCodePayeeName] ?? '') ||
    qrImagePath !== sanitizedQrImagePath;

  async function handlePickQrImage() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== ImagePicker.PermissionStatus.GRANTED) {
      setPermissionModalVisible(true);
      return;
    }

    const result = await withLockSuppression(() =>
      ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.9,
      })
    );

    if (result.canceled || !result.assets[0]) return;

    const asset = result.assets[0];
    if (asset.fileSize && asset.fileSize > MAX_FILE_SIZE_BYTES) {
      showToast(t('settings.logoTooLarge'), 'error');
      return;
    }

    try {
      const savedPath = await saveQrFile(asset.uri, asset.mimeType);
      setQrImagePath(savedPath);
      await updateSettings.mutateAsync({
        [SETTINGS_KEYS.qrCodeImagePath]: savedPath,
        [SETTINGS_KEYS.qrCodeMode]: 'static',
      });
      showToast(t('settings.qrUpdated'), 'success');
    } catch {
      showToast(t('settings.logoSaveFailed'), 'error');
    }
  }

  async function handleRemoveQrImage() {
    setQrImagePath(null);
    await updateSettings.mutateAsync({ [SETTINGS_KEYS.qrCodeImagePath]: null });
    showToast(t('settings.logoRemoved'), 'success');
  }

  async function save() {
    Keyboard.dismiss();
    setSaving(true);
    try {
      await updateSettings.mutateAsync({
        [SETTINGS_KEYS.qrCodeMode]: qrMode,
        [SETTINGS_KEYS.qrCodeUpiId]: qrUpiId,
        [SETTINGS_KEYS.qrCodePayeeName]: qrPayeeName,
        [SETTINGS_KEYS.qrCodeImagePath]: qrImagePath,
      });
      showToast(t('settings.profileUpdated'), 'success');
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScrollView
      className="flex-1 px-4"
      contentContainerStyle={{ paddingBottom: 60 }}
      keyboardShouldPersistTaps="handled"
    >
      <Card className="p-4 rounded-card bg-card border border-border mt-1 mb-4 shadow-sm">
        <View className="flex-row items-center gap-2 mb-2">
          <Icon as={QrCode} size={18} className="text-primary" />
          <Text className="text-sm font-bold text-foreground">
            {t('settings.qrCodeTitle')}
          </Text>
        </View>

        <Text className="text-xs text-muted-foreground mb-4">
          {t('settings.qrCodeDesc')}
        </Text>

        {/* Mode Selector Tabs */}
        <View className="flex-row gap-2 mb-5">
          {[
            { key: 'off', label: t('settings.qrModeDisabled') },
            { key: 'upi', label: t('settings.qrModeUpi') },
            { key: 'static', label: t('settings.qrModeStatic') },
          ].map((m) => (
            <Pressable
              key={m.key}
              onPress={() => setQrMode(m.key as any)}
              className={cn(
                'flex-1 items-center justify-center rounded-xl border py-2.5 active:scale-95 transition-all',
                qrMode === m.key
                  ? 'border-primary bg-primary/10'
                  : 'border-border bg-card'
              )}
            >
              <Text
                className={cn(
                  'text-xs font-bold',
                  qrMode === m.key ? 'text-primary' : 'text-muted-foreground'
                )}
              >
                {m.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Dynamic UPI Configuration */}
        {qrMode === 'upi' && (
          <View className="gap-3.5 pt-2 border-t border-border/60">
            <View>
              <Text className="text-xs font-semibold text-foreground mb-1.5">
                {t('settings.qrUpiIdLabel')}
              </Text>
              <Input
                value={qrUpiId}
                onChangeText={setQrUpiId}
                placeholder="e.g. storename@okaxis or 9876543210@paytm"
                autoCapitalize="none"
                autoCorrect={false}
                className="rounded-xl border border-border px-3.5 py-2.5 text-sm font-mono"
              />
              <Text className="text-[10px] text-muted-foreground mt-1">
                {t('settings.qrUpiHint')}
              </Text>
            </View>

            <View>
              <Text className="text-xs font-semibold text-foreground mb-1.5">
                {t('settings.qrPayeeNameLabel')}
              </Text>
              <Input
                value={qrPayeeName}
                onChangeText={setQrPayeeName}
                placeholder="e.g. Hakt Technologies Pvt Ltd"
                className="rounded-xl border border-border px-3.5 py-2.5 text-sm"
              />
            </View>
          </View>
        )}

        {/* Static QR Image Upload */}
        {qrMode === 'static' && (
          <View className="pt-2 border-t border-border/60">
            <Text className="text-xs font-semibold text-foreground mb-1.5">
              {t('settings.qrUploadImage')}
            </Text>
            <Text className="text-[11px] text-muted-foreground mb-3">
              {t('settings.qrUploadHint')}
            </Text>

            <View className="flex-row items-center gap-4">
              <View className="relative">
                {qrImagePath ? (
                  <Image
                    source={{ uri: qrImagePath }}
                    className="w-24 h-24 rounded-2xl bg-muted border border-border"
                  />
                ) : (
                  <View className="w-24 h-24 rounded-2xl bg-muted/50 border border-dashed border-border items-center justify-center">
                    <Icon as={QrCode} size={28} className="text-muted-foreground" />
                  </View>
                )}
                {qrImagePath && (
                  <Pressable
                    onPress={handleRemoveQrImage}
                    className="absolute -top-1.5 -right-1.5 bg-destructive rounded-full p-1 shadow-xs"
                  >
                    <Icon as={X} size={11} className="text-white" />
                  </Pressable>
                )}
              </View>

              <View className="flex-1">
                <Button
                  onPress={handlePickQrImage}
                  variant="outline"
                  size="sm"
                  className="rounded-xl flex-row items-center gap-1.5 self-start px-3 h-9"
                >
                  <Icon as={Camera} size={13} className="text-foreground" />
                  <Text className="text-xs font-semibold text-foreground">
                    {qrImagePath ? t('settings.qrChangeImage') : t('settings.qrUploadImage')}
                  </Text>
                </Button>
              </View>
            </View>
          </View>
        )}
      </Card>

      {/* Save Button */}
      {isDirty && (
        <View className="mb-4">
          <Button
            onPress={save}
            loading={saving}
            className="rounded-2xl h-11 bg-primary active:opacity-90 shadow-sm"
          >
            <Text className="font-semibold text-sm text-primary-foreground">
              {t('common.save')}
            </Text>
          </Button>
        </View>
      )}

      {/* Permission Modal */}
      <AlertModal
        visible={permissionModalVisible}
        title={t('settings.permissionRequired')}
        message={t('settings.mediaPermissionMsg')}
        type="warning"
        confirmText={t('settings.openSettings')}
        cancelText={t('common.cancel')}
        onConfirm={() => {
          setPermissionModalVisible(false);
          Linking.openSettings();
        }}
        onCancel={() => setPermissionModalVisible(false)}
      />
    </ScrollView>
  );
}
