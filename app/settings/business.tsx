import * as React from 'react';
import { useState } from 'react';
import { View, ScrollView, Pressable, Image, Keyboard, Linking } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import {
  Building2,
  Phone,
  MapPin,
  Camera,
  X,
  Coins,
  Check,
} from 'lucide-react-native';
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
import { CURRENCIES } from '@/stores/onboardingStore';
import { useUiStore } from '@/stores/uiStore';
import { useTranslation } from '@/lib/i18n';
import { withLockSuppression } from '@/stores/appLockStore';
import { cn } from '@/lib/utils';

const LOGO_DIR = `${FileSystem.documentDirectory ?? ''}business/`;
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

async function ensureLogoDir(): Promise<void> {
  const info = await FileSystem.getInfoAsync(LOGO_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(LOGO_DIR, { intermediates: true });
  }
}

async function saveLogoFile(sourceUri: string, mimeType?: string | null): Promise<string> {
  await ensureLogoDir();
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
  const destPath = `${LOGO_DIR}logo_${ts}.${safeExt}`;
  const existing = await FileSystem.readDirectoryAsync(LOGO_DIR).catch(() => [] as string[]);
  for (const f of existing) {
    if (f.startsWith('logo_')) {
      await FileSystem.deleteAsync(`${LOGO_DIR}${f}`, { idempotent: true });
    }
  }
  await FileSystem.copyAsync({ from: sourceUri, to: destPath });
  return destPath;
}

export default function BusinessSettingsScreen() {
  const { data: settings, isLoading } = useSettings();
  const { t } = useTranslation();

  return (
    <Screen>
      <PageHeader
        title={t('settings.businessIdentity')}
        subtitle={t('settings.businessInfo')}
        showBack
      />
      {!isLoading && <BusinessForm initial={settings ?? {}} />}
    </Screen>
  );
}

function BusinessForm({ initial }: { initial: SettingsMap }) {
  const updateSettings = useUpdateSettings();
  const showToast = useUiStore((s) => s.showToast);
  const { t } = useTranslation();

  const [businessName, setBusinessName] = useState(initial[SETTINGS_KEYS.businessName] ?? '');
  const [phone, setPhone] = useState(initial[SETTINGS_KEYS.phone] ?? '');
  const [address, setAddress] = useState(initial[SETTINGS_KEYS.address] ?? '');
  const [logoUri, setLogoUri] = useState<string | null>(initial[SETTINGS_KEYS.logoPath] ?? null);
  const [currencyCode, setCurrencyCode] = useState(initial[SETTINGS_KEYS.businessCurrency] ?? 'INR');
  const [currencySymbol, setCurrencySymbol] = useState(initial[SETTINGS_KEYS.currencySymbol] ?? '₹');

  const [saving, setSaving] = useState(false);
  const [permissionModalVisible, setPermissionModalVisible] = useState(false);

  const isDirty =
    businessName !== (initial[SETTINGS_KEYS.businessName] ?? '') ||
    phone !== (initial[SETTINGS_KEYS.phone] ?? '') ||
    address !== (initial[SETTINGS_KEYS.address] ?? '') ||
    currencyCode !== (initial[SETTINGS_KEYS.businessCurrency] ?? 'INR') ||
    currencySymbol !== (initial[SETTINGS_KEYS.currencySymbol] ?? '₹') ||
    logoUri !== (initial[SETTINGS_KEYS.logoPath] ?? null);

  async function pickLogo() {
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
        quality: 0.85,
      })
    );

    if (result.canceled || !result.assets[0]) return;

    const asset = result.assets[0];
    if (asset.fileSize && asset.fileSize > MAX_FILE_SIZE_BYTES) {
      showToast(t('settings.logoTooLarge'), 'error');
      return;
    }

    try {
      const savedPath = await saveLogoFile(asset.uri, asset.mimeType);
      setLogoUri(savedPath);
      await updateSettings.mutateAsync({ [SETTINGS_KEYS.logoPath]: savedPath });
      showToast(t('settings.logoUpdated'), 'success');
    } catch {
      showToast(t('settings.logoSaveFailed'), 'error');
    }
  }

  async function removeLogo() {
    setLogoUri(null);
    await updateSettings.mutateAsync({ [SETTINGS_KEYS.logoPath]: null });
    showToast(t('settings.logoRemoved'), 'success');
  }

  async function save() {
    Keyboard.dismiss();
    setSaving(true);
    try {
      await updateSettings.mutateAsync({
        [SETTINGS_KEYS.businessName]: businessName,
        [SETTINGS_KEYS.phone]: phone,
        [SETTINGS_KEYS.address]: address,
        [SETTINGS_KEYS.businessCurrency]: currencyCode,
        [SETTINGS_KEYS.currencySymbol]: currencySymbol,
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
      {/* Business Identity Card */}
      <Card className="p-4 rounded-card bg-card border border-border mt-1 mb-4 shadow-sm">
        <View className="flex-row items-center gap-2 mb-4">
          <Icon as={Building2} size={18} className="text-primary" />
          <Text className="text-sm font-bold text-foreground">
            {t('settings.businessIdentity')}
          </Text>
        </View>

        {/* Logo Picker Row */}
        <View className="flex-row items-center gap-4 mb-5 pb-4 border-b border-border/60">
          <View className="relative">
            {logoUri ? (
              <Image
                source={{ uri: logoUri }}
                className="w-16 h-16 rounded-2xl bg-muted border border-border"
              />
            ) : (
              <View className="w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20 items-center justify-center">
                <Text className="text-xl font-black text-primary">
                  {(businessName || 'Z')[0]?.toUpperCase()}
                </Text>
              </View>
            )}
            {logoUri && (
              <Pressable
                onPress={removeLogo}
                className="absolute -top-1.5 -right-1.5 bg-destructive rounded-full p-1 shadow-xs"
              >
                <Icon as={X} size={11} className="text-white" />
              </Pressable>
            )}
          </View>

          <View className="flex-1">
            <Text className="text-xs font-bold text-foreground mb-0.5">
              {t('settings.businessLogo')}
            </Text>
            <Text className="text-[11px] text-muted-foreground mb-2">
              {t('settings.businessLogoHint')}
            </Text>
            <Button
              onPress={pickLogo}
              variant="outline"
              size="sm"
              className="h-8 rounded-xl flex-row items-center gap-1.5 self-start px-3"
            >
              <Icon as={Camera} size={13} className="text-foreground" />
              <Text className="text-xs font-semibold text-foreground">
                {logoUri ? t('settings.changeLogo') : t('settings.uploadLogo')}
              </Text>
            </Button>
          </View>
        </View>

        {/* Inputs */}
        <View className="gap-3.5">
          <View>
            <Text className="text-xs font-semibold text-foreground mb-1.5">
              {t('settings.businessName')}
            </Text>
            <Input
              value={businessName}
              onChangeText={setBusinessName}
              placeholder={t('settings.businessNamePlaceholder')}
              className="rounded-xl border border-border px-3.5 py-2.5 text-sm"
            />
          </View>

          <View>
            <Text className="text-xs font-semibold text-foreground mb-1.5">
              {t('settings.contactPhone')}
            </Text>
            <Input
              value={phone}
              onChangeText={setPhone}
              placeholder={t('settings.phonePlaceholder')}
              keyboardType="phone-pad"
              className="rounded-xl border border-border px-3.5 py-2.5 text-sm"
            />
          </View>

          <View>
            <Text className="text-xs font-semibold text-foreground mb-1.5">
              {t('settings.storeAddress')}
            </Text>
            <Input
              value={address}
              onChangeText={setAddress}
              placeholder={t('settings.addressPlaceholder')}
              multiline
              numberOfLines={2}
              className="rounded-xl border border-border px-3.5 py-2.5 text-sm min-h-[60px]"
            />
          </View>
        </View>
      </Card>

      {/* Operating Currency Card */}
      <Card className="p-4 rounded-card bg-card border border-border mb-4 shadow-sm">
        <View className="flex-row items-center gap-2 mb-3">
          <Icon as={Coins} size={18} className="text-primary" />
          <Text className="text-sm font-bold text-foreground">
            {t('settings.operatingCurrency')}
          </Text>
        </View>

        <Text className="text-xs text-muted-foreground mb-3">
          {t('settings.operatingCurrencySubtitle')}
        </Text>

        <View className="gap-2">
          {CURRENCIES.map((cur) => {
            const isSelected = currencyCode === cur.code;
            return (
              <Pressable
                key={cur.code}
                onPress={() => {
                  setCurrencyCode(cur.code);
                  setCurrencySymbol(cur.symbol);
                }}
                className={cn(
                  'flex-row items-center justify-between p-3 rounded-2xl border transition-all active:scale-[0.99]',
                  isSelected
                    ? 'border-primary bg-primary/10'
                    : 'border-border bg-card'
                )}
              >
                <View className="flex-row items-center gap-3">
                  <View
                    className={cn(
                      'w-9 h-9 rounded-xl items-center justify-center font-bold text-sm',
                      isSelected ? 'bg-primary text-white' : 'bg-muted text-foreground'
                    )}
                  >
                    <Text
                      className={cn(
                        'text-sm font-black',
                        isSelected ? 'text-primary-foreground' : 'text-foreground'
                      )}
                    >
                      {cur.symbol}
                    </Text>
                  </View>
                  <View>
                    <Text className="text-xs font-bold text-foreground">{cur.label}</Text>
                    <Text className="text-[10px] text-muted-foreground font-mono">
                      {cur.code}
                    </Text>
                  </View>
                </View>

                {isSelected && (
                  <View className="w-6 h-6 rounded-full bg-primary items-center justify-center">
                    <Icon as={Check} size={13} className="text-primary-foreground" />
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>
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

      {/* Media Permission Modal */}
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
