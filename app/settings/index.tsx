import * as React from 'react';
import { useState, useCallback } from 'react';
import { View, ScrollView, Pressable, Switch, Image, Alert } from 'react-native';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import {
  Building2,
  ChevronRight,
  Coins,
  Percent,
  Receipt,
  Globe,
  Check,
  Printer,
  Lock,
  Database,
  Sun,
  Moon,
  Monitor,
  X,
  Camera,
} from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { useSettings, useUpdateSettings } from '@/hooks/useSettings';
import { SETTINGS_KEYS, type SettingsMap } from '@/repositories/settings.repo';
import { CURRENCIES } from '@/stores/onboardingStore';
import { useThemeStore } from '@/stores/themeStore';
import { useUiStore } from '@/stores/uiStore';
import { withLockSuppression } from '@/stores/appLockStore';
import { PageHeader } from '@/components/shared/page-header';
import { AlertModal } from '@/components/shared/alert-modal';
import { useTranslation } from '@/lib/i18n';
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
  // Derive extension: prefer mimeType (reliable on Android content:// URIs),
  // then fall back to parsing the URI path.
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
  // Use a timestamp so the new path always differs from the old one.
  // This busts React Native's image cache so the UI shows the new logo immediately.
  const ts = Date.now();
  const destPath = `${LOGO_DIR}logo_${ts}.${safeExt}`;
  // Delete all previously saved logo files before writing the new one.
  const existing = await FileSystem.readDirectoryAsync(LOGO_DIR).catch(() => [] as string[]);
  for (const f of existing) {
    await FileSystem.deleteAsync(`${LOGO_DIR}${f}`, { idempotent: true });
  }
  await FileSystem.copyAsync({ from: sourceUri, to: destPath });
  return destPath;
}

async function deleteLogoFile(logoPath: string): Promise<void> {
  await FileSystem.deleteAsync(logoPath, { idempotent: true });
}

export default function SettingsScreen() {
  const { data: settings, isLoading } = useSettings();
  const { t } = useTranslation();

  return (
    <Screen>
      <PageHeader
        title={t('settings.settings')}
        subtitle={t('settings.settingsSubtitle')}
        showBack
      />

      {!isLoading && <BusinessProfileForm key="loaded" initial={settings ?? {}} />}
    </Screen>
  );
}

function BusinessProfileForm({ initial }: { initial: SettingsMap }) {
  const updateSettings = useUpdateSettings();
  const showToast = useUiStore((s) => s.showToast);
  const { t } = useTranslation();

  const [businessName, setBusinessName] = useState(initial[SETTINGS_KEYS.businessName] ?? '');
  const [phone, setPhone] = useState(initial[SETTINGS_KEYS.phone] ?? '');
  const [address, setAddress] = useState(initial[SETTINGS_KEYS.address] ?? '');
  const [currencyCode, setCurrencyCode] = useState(initial[SETTINGS_KEYS.businessCurrency] ?? 'INR');
  const [currencySymbol, setCurrencySymbol] = useState(initial[SETTINGS_KEYS.currencySymbol] ?? '₹');
  const [taxEnabled, setTaxEnabled] = useState(initial[SETTINGS_KEYS.taxEnabled] === 'true');
  const [taxRate, setTaxRate] = useState(initial[SETTINGS_KEYS.taxRate] ?? '');
  const [receiptFooter, setReceiptFooter] = useState(initial[SETTINGS_KEYS.receiptFooter] ?? '');
  const [logoUri, setLogoUri] = useState<string | null>(initial[SETTINGS_KEYS.logoPath] ?? null);
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      await updateSettings.mutateAsync({
        [SETTINGS_KEYS.businessName]: businessName,
        [SETTINGS_KEYS.phone]: phone,
        [SETTINGS_KEYS.address]: address,
        [SETTINGS_KEYS.businessCurrency]: currencyCode,
        [SETTINGS_KEYS.currencySymbol]: currencySymbol,
        [SETTINGS_KEYS.taxEnabled]: String(taxEnabled),
        [SETTINGS_KEYS.taxRate]: taxRate || '0',
        [SETTINGS_KEYS.receiptFooter]: receiptFooter,
        [SETTINGS_KEYS.logoPath]: logoUri,
      });
      showToast(t('settings.profileUpdated'), 'success');
    } finally {
      setSaving(false);
    }
  }

  const handleLogoChange = useCallback(
    async (uri: string) => {
      setLogoUri(uri);
      await updateSettings.mutateAsync({ [SETTINGS_KEYS.logoPath]: uri });
    },
    [updateSettings],
  );

  const handleLogoRemove = useCallback(async () => {
    if (logoUri) await deleteLogoFile(logoUri).catch(() => {});
    setLogoUri(null);
    await updateSettings.mutateAsync({ [SETTINGS_KEYS.logoPath]: null });
  }, [logoUri, updateSettings]);

  return (
    <ScrollView className="flex-1 px-4 py-4" keyboardShouldPersistTaps="handled" contentContainerClassName="pb-12">
      {/* Business Details Card */}
      <Card className="p-4 rounded-card bg-card border border-border mb-4 shadow-sm">
        <View className="flex-row items-center gap-2 mb-3">
          <Icon as={Building2} size={18} className="text-primary" />
          <Text className="text-sm font-bold text-foreground">{t('settings.businessIdentity')}</Text>
        </View>

        {/* Logo Picker */}
        <LogoPicker
          logoUri={logoUri}
          onLogoChange={handleLogoChange}
          onLogoRemove={handleLogoRemove}
        />

        <View className="mb-3.5">
          <Text className="text-xs font-semibold text-foreground mb-1.5">{t('settings.businessName')}</Text>
          <Input
            value={businessName}
            onChangeText={setBusinessName}
            placeholder={t('settings.businessNamePlaceholder')}
            className="rounded-xl border border-border px-3.5 py-2.5 text-sm"
          />
        </View>

        <View className="mb-3.5">
          <Text className="text-xs font-semibold text-foreground mb-1.5">{t('settings.contactPhone')}</Text>
          <Input
            value={phone}
            onChangeText={setPhone}
            placeholder={t('settings.phonePlaceholder')}
            keyboardType="phone-pad"
            className="rounded-xl border border-border px-3.5 py-2.5 text-sm"
          />
        </View>

        <View className="mb-1">
          <Text className="text-xs font-semibold text-foreground mb-1.5">{t('settings.storeAddress')}</Text>
          <Input
            value={address}
            onChangeText={setAddress}
            placeholder={t('settings.addressPlaceholder')}
            className="rounded-xl border border-border px-3.5 py-2.5 text-sm"
          />
        </View>
      </Card>

      {/* App Language Section */}
      <Text className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground mb-2 px-1">
        {t('settings.language')}
      </Text>
      <LanguagePicker />

      {/* Operating Currency Card */}
      <Card className="p-4 rounded-card bg-card border border-border mb-4 shadow-sm">
        <View className="flex-row items-center gap-2 mb-3">
          <Icon as={Coins} size={18} className="text-primary" />
          <Text className="text-sm font-bold text-foreground">{t('settings.operatingCurrency')}</Text>
        </View>

        <View className="flex-row items-center gap-2">
          <View className="h-9 w-9 items-center justify-center rounded-xl bg-muted">
            <Icon as={Coins} size={15} className="text-muted-foreground" />
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-1">
            <View className="flex-row items-center gap-2">
              {CURRENCIES.map((c) => {
                const selected = currencyCode === c.code;
                return (
                  <Pressable
                    key={c.code}
                    onPress={() => {
                      setCurrencyCode(c.code);
                      setCurrencySymbol(c.symbol);
                    }}
                    className={cn( 'min-h-9 rounded-xl px-3.5 flex-row items-center justify-center active:scale-95', selected ? 'bg-primary' : 'border border-border bg-card' )}
                  >
                    <Text
                      className={cn( 'text-xs font-bold', selected ? 'text-primary-foreground' : 'text-muted-foreground' )}
                    >
                      {c.symbol} {c.code}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        </View>
      </Card>

      {/* Sales Tax Configuration Card */}
      <Card className="p-4 rounded-card bg-card border border-border mb-4 shadow-sm">
        <View className="flex-row items-center gap-2 mb-3">
          <Icon as={Percent} size={18} className="text-primary" />
          <Text className="text-sm font-bold text-foreground">{t('settings.taxConfig')}</Text>
        </View>

        <View
          className={cn( 'rounded-2xl p-3.5 border', taxEnabled ? 'border-primary/30 bg-primary/5' : 'border-border bg-muted/40' )}
        >
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-3 flex-1 pr-2">
              <View
                className={cn( 'h-10 w-10 rounded-xl items-center justify-center', taxEnabled ? 'bg-primary/15' : 'bg-muted' )}
              >
                <Icon as={Percent} size={18} className={taxEnabled ? 'text-primary' : 'text-muted-foreground'} />
              </View>
              <View className="flex-1">
                <Text className="text-sm font-bold text-foreground">{t('settings.enableTaxOnSales')}</Text>
                <Text className="text-xs text-muted-foreground mt-0.5">
                  {taxEnabled ? t('settings.taxAppliedAuto') : t('settings.taxCalculationDisabled')}
                </Text>
              </View>
            </View>
            <Switch value={taxEnabled} onValueChange={setTaxEnabled} />
          </View>

          {taxEnabled && (
            <View className="mt-3.5 pt-3 border-t border-primary/15">
              <Text className="text-xs font-semibold text-foreground mb-1.5">
                {t('settings.defaultTaxRate')}
              </Text>
              <Input
                value={taxRate}
                onChangeText={setTaxRate}
                placeholder={t('settings.taxRatePlaceholder')}
                keyboardType="decimal-pad"
                className="rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm"
              />
            </View>
          )}
        </View>
      </Card>

      {/* Receipt Customization Card */}
      <Card className="p-4 rounded-card bg-card border border-border mb-4 shadow-sm">
        <View className="flex-row items-center gap-2 mb-3">
          <Icon as={Receipt} size={18} className="text-primary" />
          <Text className="text-sm font-bold text-foreground">{t('settings.receiptCustomization')}</Text>
        </View>

        <View>
          <Text className="text-xs font-semibold text-foreground mb-1.5">
            {t('settings.receiptFooterMessage')}
          </Text>
          <Input
            value={receiptFooter}
            onChangeText={setReceiptFooter}
            placeholder={t('settings.receiptFooterPlaceholder')}
            className="rounded-xl border border-border px-3.5 py-2.5 text-sm"
          />
        </View>

        <Button onPress={save} loading={saving} className="mt-4 rounded-2xl h-11 bg-primary active:opacity-90 shadow-sm">
          <Text className="font-semibold text-primary-foreground">{t('common.save')}</Text>
        </Button>
      </Card>

      {/* Navigation Sub-Modules */}
      <Text className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground mb-2 px-1">
        {t('settings.hardwareAndSystem')}
      </Text>

      <View className="gap-2.5 mb-5">
        <Pressable
          onPress={() => router.push('/settings/printer')}
          className="active:opacity-95"
          accessibilityLabel={t('settings.manageThermalPrinter')}
        >
          <Card className="p-4 rounded-card bg-card border border-border flex-row items-center justify-between shadow-sm">
            <View className="flex-row items-center gap-3.5">
              <View className="h-10 w-10 rounded-xl bg-primary/10 items-center justify-center">
                <Icon as={Printer} size={20} className="text-primary" />
              </View>
              <View>
                <Text className="font-bold text-sm text-foreground">{t('settings.thermalPrinter')}</Text>
                <Text className="text-xs text-muted-foreground">{t('settings.bluetoothPrinterSub')}</Text>
              </View>
            </View>
            <Icon as={ChevronRight} size={18} className="text-muted-foreground" />
          </Card>
        </Pressable>

        <Pressable
          onPress={() => router.push('/settings/app-lock')}
          className="active:opacity-95"
          accessibilityLabel={t('settings.manageAppSecurity')}
        >
          <Card className="p-4 rounded-card bg-card border border-border flex-row items-center justify-between shadow-sm">
            <View className="flex-row items-center gap-3.5">
              <View className="h-10 w-10 rounded-xl bg-primary/10 items-center justify-center">
                <Icon as={Lock} size={20} className="text-primary" />
              </View>
              <View>
                <Text className="font-bold text-sm text-foreground">{t('settings.appSecurity')}</Text>
                <Text className="text-xs text-muted-foreground">{t('settings.pinAndBiometricSub')}</Text>
              </View>
            </View>
            <Icon as={ChevronRight} size={18} className="text-muted-foreground" />
          </Card>
        </Pressable>

        <Pressable
          onPress={() => router.push('/settings/backup')}
          className="active:opacity-95"
          accessibilityLabel={t('settings.exportOrRestoreBackup')}
        >
          <Card className="p-4 rounded-card bg-card border border-border flex-row items-center justify-between shadow-sm">
            <View className="flex-row items-center gap-3.5">
              <View className="h-10 w-10 rounded-xl bg-primary/10 items-center justify-center">
                <Icon as={Database} size={20} className="text-primary" />
              </View>
              <View>
                <Text className="font-bold text-sm text-foreground">{t('settings.dataBackup')}</Text>
                <Text className="text-xs text-muted-foreground">{t('settings.exportJsonSub')}</Text>
              </View>
            </View>
            <Icon as={ChevronRight} size={18} className="text-muted-foreground" />
          </Card>
        </Pressable>
      </View>

      {/* Appearance Section */}
      <Text className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground mb-2 px-1">
        {t('settings.appearance')}
      </Text>
      <ThemePicker />
    </ScrollView>
  );
}

// ---------------------------------------------------------------------------
// LogoPicker
// ---------------------------------------------------------------------------
interface LogoPickerProps {
  logoUri: string | null;
  onLogoChange: (uri: string) => Promise<void>;
  onLogoRemove: () => Promise<void>;
}

function LogoPicker({ logoUri, onLogoChange, onLogoRemove }: LogoPickerProps) {
  const { t } = useTranslation();
  const [imageError, setImageError] = useState(false);
  const [picking, setPicking] = useState(false);
  const [showRemoveModal, setShowRemoveModal] = useState(false);

  const showImage = !!logoUri && !imageError;

  async function pickLogo() {
    if (picking) return;
    setPicking(true);
    try {
      await withLockSuppression(async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.85,
          exif: false,
        });
        if (result.canceled || !result.assets[0]?.uri) return;

        const asset = result.assets[0];
        if (asset.fileSize && asset.fileSize > MAX_FILE_SIZE_BYTES) {
          Alert.alert(
            t('settings.logoPickerTitle'),
            'Image is too large. Please choose a smaller photo (under 10 MB).'
          );
          return;
        }

        const savedPath = await saveLogoFile(asset.uri, asset.mimeType);
        setImageError(false);
        await onLogoChange(savedPath);
      });
    } catch {
      Alert.alert(t('settings.logoPickerTitle'), 'Failed to save logo. Please try again.');
    } finally {
      setPicking(false);
    }
  }

  function confirmRemove() {
    setShowRemoveModal(true);
  }

  return (
    <View className="mb-4 pb-4 border-b border-border">
      <AlertModal
        visible={showRemoveModal}
        title={t('settings.businessLogo')}
        message={t('settings.logoRemoveConfirm')}
        type="danger"
        confirmText={t('settings.removeLogo')}
        cancelText={t('common.cancel')}
        onConfirm={() => { setShowRemoveModal(false); onLogoRemove(); }}
        onCancel={() => setShowRemoveModal(false)}
      />
      <Text className="text-xs font-semibold text-foreground mb-0">
        {t('settings.businessLogo')}
      </Text>

      <View style={{ alignSelf: 'center', marginVertical: 16, width: 112, height: 112 }}>
        <Pressable
          onPress={pickLogo}
          accessibilityLabel={showImage ? t('settings.changeLogo') : t('settings.uploadLogo')}
          className="h-full w-full items-center justify-center rounded-3xl bg-muted border border-dashed border-border active:scale-95"
        >
          {showImage ? (
            <View pointerEvents="none" className="h-full w-full">
              <Image source={{ uri: logoUri! }} className="h-full w-full rounded-3xl" resizeMode="contain" onError={() => setImageError(true)} />
            </View>
          ) : (
            <View className="items-center justify-center px-2">
              <Icon as={Camera} size={26} className="text-muted-foreground" />
              <Text className="text-[10px] font-semibold text-muted-foreground mt-1 text-center">{t('settings.uploadLogo')}</Text>
            </View>
          )}
        </Pressable>

        {showImage && (
          <Pressable 
            onPress={confirmRemove} 
            style={{ position: 'absolute', top: -12, right: -12, zIndex: 50 }}
            className="h-8 w-8 bg-destructive rounded-full items-center justify-center border-[3px] border-card active:scale-90 shadow-sm"
          >
            <Icon as={X} size={14} className="text-destructive-foreground" strokeWidth={3} />
          </Pressable>
        )}
      </View>

      <Text className="text-[10px] text-muted-foreground leading-snug text-center mt-2 px-4">
        {t('settings.logoHint')}
      </Text>
    </View>
  );
}

// ---------------------------------------------------------------------------
// LanguagePicker
// ---------------------------------------------------------------------------
function LanguagePicker() {
  const { language, setLanguage, supportedLanguages, t } = useTranslation();

  return (
    <Card className="p-4 rounded-card bg-card border border-border shadow-sm mb-5">
      <View className="flex-row items-center gap-2 mb-1">
        <Icon as={Globe} size={18} className="text-primary" />
        <Text className="text-sm font-bold text-foreground">
          {t('settings.selectLanguage')}
        </Text>
      </View>
      <Text className="text-xs text-muted-foreground mb-3.5">
        {t('settings.selectLanguageSub')}
      </Text>

      <View className="gap-2.5">
        {supportedLanguages.map((item) => {
          const isSelected = language === item.code;
          return (
            <Pressable
              key={item.code}
              onPress={() => setLanguage(item.code)}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={`Select ${item.label}`}
              className={cn( 'flex-row items-center justify-between rounded-2xl p-3.5 border active:scale-[0.99]', isSelected ? 'border-primary bg-primary/10' : 'border-border bg-card', )}
            >
              <View className="flex-row items-center gap-3">
                <Text className="text-xl">{item.flag}</Text>
                <View>
                  <Text
                    className={cn( 'text-sm font-bold', isSelected ? 'text-primary' : 'text-foreground', )}
                  >
                    {item.nativeLabel}
                  </Text>
                  <Text className="text-xs text-muted-foreground">
                    {item.label}
                  </Text>
                </View>
              </View>

              {isSelected && (
                <View className="h-6 w-6 rounded-full bg-primary items-center justify-center">
                  <Icon as={Check} size={14} className="text-primary-foreground" strokeWidth={3} />
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// ThemePicker
// ---------------------------------------------------------------------------
function ThemePicker() {
  const { mode, setMode } = useThemeStore();
  const { t } = useTranslation();

  const modes: { key: 'light' | 'dark' | 'system'; label: string; icon: typeof Sun }[] = [
    { key: 'light', label: t('settings.themeLight'), icon: Sun },
    { key: 'dark', label: t('settings.themeDark'), icon: Moon },
    { key: 'system', label: t('settings.themeSystem'), icon: Monitor },
  ];

  return (
    <Card className="p-4 rounded-card bg-card border border-border shadow-sm">
      <View className="flex-row items-center gap-2 mb-3">
        <Icon as={Sun} size={18} className="text-primary" />
        <Text className="text-sm font-bold text-foreground">{t('settings.appearance')}</Text>
      </View>

      <View className="flex-row gap-2">
        {modes.map((m) => {
          const IconComp = m.icon;
          const active = mode === m.key;
          return (
            <Pressable
              key={m.key}
              onPress={() => setMode(m.key)}
              className={cn( 'flex-1 p-3 rounded-2xl border items-center justify-center gap-1.5 active:scale-95', active ? 'border-primary bg-primary/10' : 'border-border bg-card' )}
            >
              <Icon as={IconComp} size={18} className={active ? 'text-primary' : 'text-muted-foreground'} />
              <Text className={cn('text-xs font-bold', active ? 'text-primary' : 'text-muted-foreground')}>
                {m.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </Card>
  );
}
