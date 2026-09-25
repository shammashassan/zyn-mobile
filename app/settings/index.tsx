import * as React from 'react';
import { useState, useCallback, useEffect } from 'react';
import { View, ScrollView, Pressable, Switch, Image, TextInput, Keyboard, Linking } from 'react-native';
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
  KeyRound,
  ShieldCheck,
  Clock,
  MessageCircle,
  QrCode,
  RefreshCw,
  Unlink,
  Layers,
  UserCheck,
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
import { useRoleStore } from '@/stores/roleStore';
import { hasPinSet } from '@/services/auth.service';
import { OwnerPinModal } from '@/components/shared/owner-pin-modal';
import { withLockSuppression } from '@/stores/appLockStore';
import { PageHeader } from '@/components/shared/page-header';
import { AlertModal } from '@/components/shared/alert-modal';
import { BarcodeScannerModal } from '@/components/shared/barcode-scanner-modal';
import { useTranslation } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import {
  useTrialStatus,
  useActivateSubscription,
  useSyncSubscription,
  useUnlinkSubscription,
} from '@/hooks/useTrial';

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
  // Delete only previously saved logo files before writing the new one.
  const existing = await FileSystem.readDirectoryAsync(LOGO_DIR).catch(() => [] as string[]);
  for (const f of existing) {
    if (f.startsWith('logo_')) {
      await FileSystem.deleteAsync(`${LOGO_DIR}${f}`, { idempotent: true });
    }
  }
  await FileSystem.copyAsync({ from: sourceUri, to: destPath });
  return destPath;
}

async function saveQrFile(sourceUri: string, mimeType?: string | null): Promise<string> {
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
  const [taxLabel, setTaxLabel] = useState(initial[SETTINGS_KEYS.taxLabel] ?? 'GST');
  const [taxNumber, setTaxNumber] = useState(initial[SETTINGS_KEYS.taxNumber] ?? '');
  const [receiptFooter, setReceiptFooter] = useState(initial[SETTINGS_KEYS.receiptFooter] ?? '');
  const [logoUri, setLogoUri] = useState<string | null>(initial[SETTINGS_KEYS.logoPath] ?? null);

  const [qrMode, setQrMode] = useState<'off' | 'static' | 'upi'>(
    (initial[SETTINGS_KEYS.qrCodeMode] as any) || 'off'
  );
  const rawQrImagePath = initial[SETTINGS_KEYS.qrCodeImagePath] ?? null;
  // Sanitize: if DB still has a logo_ path in qr_code_image_path (stale from before prefix separation), treat as null
  const sanitizedQrImagePath = (() => {
    if (!rawQrImagePath) return null;
    const filename = rawQrImagePath.split('/').pop() ?? '';
    return filename.startsWith('logo_') ? null : rawQrImagePath;
  })();
  const [qrImagePath, setQrImagePath] = useState<string | null>(sanitizedQrImagePath);
  const [qrUpiId, setQrUpiId] = useState(initial[SETTINGS_KEYS.qrCodeUpiId] ?? '');
  const [qrPayeeName, setQrPayeeName] = useState(initial[SETTINGS_KEYS.qrCodePayeeName] ?? '');

  const [savingBusiness, setSavingBusiness] = useState(false);
  const [savingCurrency, setSavingCurrency] = useState(false);
  const [savingTax, setSavingTax] = useState(false);
  const [savingReceipt, setSavingReceipt] = useState(false);
  const [savingQr, setSavingQr] = useState(false);

  const isQrDirty =
    qrUpiId !== (initial[SETTINGS_KEYS.qrCodeUpiId] ?? '') ||
    qrPayeeName !== (initial[SETTINGS_KEYS.qrCodePayeeName] ?? '');

  // On mount: if qr_code_image_path had a stale logo_ path, clear it from DB
  useEffect(() => {
    if (rawQrImagePath && rawQrImagePath !== sanitizedQrImagePath) {
      updateSettings.mutate({ [SETTINGS_KEYS.qrCodeImagePath]: null });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isBusinessDirty =
    businessName !== (initial[SETTINGS_KEYS.businessName] ?? '') ||
    phone !== (initial[SETTINGS_KEYS.phone] ?? '') ||
    address !== (initial[SETTINGS_KEYS.address] ?? '');

  const isCurrencyDirty =
    currencyCode !== (initial[SETTINGS_KEYS.businessCurrency] ?? 'INR') ||
    currencySymbol !== (initial[SETTINGS_KEYS.currencySymbol] ?? '₹');

  const isTaxDirty =
    taxEnabled !== (initial[SETTINGS_KEYS.taxEnabled] === 'true') ||
    taxRate !== (initial[SETTINGS_KEYS.taxRate] ?? '') ||
    taxLabel !== (initial[SETTINGS_KEYS.taxLabel] ?? 'GST') ||
    taxNumber !== (initial[SETTINGS_KEYS.taxNumber] ?? '');

  const isReceiptDirty = receiptFooter !== (initial[SETTINGS_KEYS.receiptFooter] ?? '');

  async function saveBusiness() {
    Keyboard.dismiss();
    setSavingBusiness(true);
    try {
      await updateSettings.mutateAsync({
        [SETTINGS_KEYS.businessName]: businessName,
        [SETTINGS_KEYS.phone]: phone,
        [SETTINGS_KEYS.address]: address,
      });
      showToast(t('settings.profileUpdated'), 'success');
    } finally {
      setSavingBusiness(false);
    }
  }

  async function saveCurrency() {
    Keyboard.dismiss();
    setSavingCurrency(true);
    try {
      await updateSettings.mutateAsync({
        [SETTINGS_KEYS.businessCurrency]: currencyCode,
        [SETTINGS_KEYS.currencySymbol]: currencySymbol,
      });
      showToast(t('settings.profileUpdated'), 'success');
    } finally {
      setSavingCurrency(false);
    }
  }

  async function saveTax() {
    Keyboard.dismiss();
    setSavingTax(true);
    try {
      await updateSettings.mutateAsync({
        [SETTINGS_KEYS.taxEnabled]: String(taxEnabled),
        [SETTINGS_KEYS.taxRate]: taxRate || '0',
        [SETTINGS_KEYS.taxLabel]: taxLabel,
        [SETTINGS_KEYS.taxNumber]: taxNumber,
      });
      showToast(t('settings.profileUpdated'), 'success');
    } finally {
      setSavingTax(false);
    }
  }

  async function saveReceipt() {
    Keyboard.dismiss();
    setSavingReceipt(true);
    try {
      await updateSettings.mutateAsync({
        [SETTINGS_KEYS.receiptFooter]: receiptFooter,
      });
      showToast(t('settings.profileUpdated'), 'success');
    } finally {
      setSavingReceipt(false);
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
    if (logoUri) await deleteLogoFile(logoUri).catch(() => { });
    setLogoUri(null);
    await updateSettings.mutateAsync({ [SETTINGS_KEYS.logoPath]: null });
  }, [logoUri, updateSettings]);

  const handleQrModeChange = useCallback(
    async (mode: 'off' | 'static' | 'upi') => {
      setQrMode(mode);
      await updateSettings.mutateAsync({ [SETTINGS_KEYS.qrCodeMode]: mode });
    },
    [updateSettings],
  );

  const handleQrImageChange = useCallback(
    async (uri: string) => {
      setQrImagePath(uri);
      await updateSettings.mutateAsync({ [SETTINGS_KEYS.qrCodeImagePath]: uri });
    },
    [updateSettings],
  );

  const handleQrImageRemove = useCallback(async () => {
    if (qrImagePath) await deleteLogoFile(qrImagePath).catch(() => {});
    setQrImagePath(null);
    await updateSettings.mutateAsync({ [SETTINGS_KEYS.qrCodeImagePath]: null });
  }, [qrImagePath, updateSettings]);

  async function saveUpiDetails() {
    Keyboard.dismiss();
    setSavingQr(true);
    try {
      await updateSettings.mutateAsync({
        [SETTINGS_KEYS.qrCodeUpiId]: qrUpiId.trim(),
        [SETTINGS_KEYS.qrCodePayeeName]: qrPayeeName.trim(),
      });
      showToast(t('settings.profileUpdated'), 'success');
    } finally {
      setSavingQr(false);
    }
  }

  const [counterNumber, setCounterNumber] = useState<number>(
    parseInt(initial[SETTINGS_KEYS.counterNumber] ?? '0', 10) || 0
  );
  const [, setSavingCounter] = useState(false);

  const { isCashierMode, setCashierMode } = useRoleStore();
  const [showCashierPinModal, setShowCashierPinModal] = useState(false);
  const [showPinRequiredModal, setShowPinRequiredModal] = useState(false);

  async function handleSelectCounter(num: number) {
    setCounterNumber(num);
    setSavingCounter(true);
    try {
      await updateSettings.mutateAsync({
        [SETTINGS_KEYS.counterNumber]: num > 0 ? String(num) : null,
      });
      showToast(t('settings.profileUpdated'), 'success');
    } finally {
      setSavingCounter(false);
    }
  }

  async function handleToggleCashierMode(value: boolean) {
    if (value) {
      const hasPin = await hasPinSet();
      if (!hasPin) {
        setShowPinRequiredModal(true);
        return;
      }
      setCashierMode(true);
      showToast(t('settings.cashierModeActiveBadge'), 'success');
    } else {
      setShowCashierPinModal(true);
    }
  }

  function getInvoicePreview(num: number): string {
    const d = new Date();
    const yy = String(d.getFullYear()).slice(-2);
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const dateStr = `${yy}${mm}${dd}`;
    return num > 0
      ? `SALE-${dateStr}-${num}001`
      : `SALE-${dateStr}-0001`;
  }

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

        {isBusinessDirty && (
          <Button onPress={saveBusiness} loading={savingBusiness} className="mt-4 rounded-2xl h-11 bg-primary active:opacity-90 shadow-sm">
            <Text className="font-semibold text-primary-foreground">{t('common.save')}</Text>
          </Button>
        )}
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
                    className={cn('min-h-9 rounded-xl px-3.5 flex-row items-center justify-center active:scale-95', selected ? 'bg-primary' : 'border border-border bg-card')}
                  >
                    <Text
                      className={cn('text-xs font-bold', selected ? 'text-primary-foreground' : 'text-muted-foreground')}
                    >
                      {c.symbol} {c.code}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        </View>

        {isCurrencyDirty && (
          <Button onPress={saveCurrency} loading={savingCurrency} className="mt-4 rounded-2xl h-11 bg-primary active:opacity-90 shadow-sm">
            <Text className="font-semibold text-primary-foreground">{t('common.save')}</Text>
          </Button>
        )}
      </Card>

      {/* Sales Tax Configuration Card */}
      <Card className="p-4 rounded-card bg-card border border-border mb-4 shadow-sm">
        <View className="flex-row items-center gap-2 mb-3">
          <Icon as={Percent} size={18} className="text-primary" />
          <Text className="text-sm font-bold text-foreground">{t('settings.taxConfig')}</Text>
        </View>

        {/* GSTIN / Tax ID Number Field */}
        <View className="mb-3.5">
          <Text className="text-xs font-semibold text-foreground mb-1.5">
            {t('settings.taxNumberLabel')}
          </Text>
          <Input
            value={taxNumber}
            onChangeText={setTaxNumber}
            placeholder={t('settings.taxNumberPlaceholder')}
            autoCapitalize="characters"
            className="rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm font-mono"
          />
        </View>

        {/* Tax Label Type Selector */}
        <View className="mb-3.5">
          <Text className="text-xs font-semibold text-foreground mb-1.5">
            {t('settings.taxLabelType')}
          </Text>
          <View className="flex-row gap-2">
            {['GST', 'VAT', 'Tax'].map((label) => (
              <Pressable
                key={label}
                onPress={() => setTaxLabel(label)}
                className={cn(
                  'flex-1 items-center justify-center rounded-xl border py-2.5 active:scale-95',
                  taxLabel === label
                    ? 'border-primary bg-primary/10'
                    : 'border-border bg-card'
                )}
              >
                <Text
                  className={cn(
                    'text-xs font-bold',
                    taxLabel === label ? 'text-primary' : 'text-muted-foreground'
                  )}
                >
                  {label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View
          className={cn(
            'rounded-2xl p-3.5 border',
            taxEnabled ? 'border-primary/30 bg-primary/5' : 'border-border bg-muted/40'
          )}
        >
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-3 flex-1 pr-2">
              <View
                className={cn(
                  'h-10 w-10 rounded-xl items-center justify-center',
                  taxEnabled ? 'bg-primary/15' : 'bg-muted'
                )}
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

        {isTaxDirty && (
          <Button onPress={saveTax} loading={savingTax} className="mt-4 rounded-2xl h-11 bg-primary active:opacity-90 shadow-sm">
            <Text className="font-semibold text-primary-foreground">{t('common.save')}</Text>
          </Button>
        )}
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

        {isReceiptDirty && (
          <Button onPress={saveReceipt} loading={savingReceipt} className="mt-4 rounded-2xl h-11 bg-primary active:opacity-90 shadow-sm">
            <Text className="font-semibold text-primary-foreground">{t('common.save')}</Text>
          </Button>
        )}
      </Card>

      {/* Payment QR Code Configuration Card */}
      <Card className="p-4 rounded-card bg-card border border-border mb-4 shadow-sm">
        <View className="flex-row items-center gap-2 mb-1">
          <Icon as={QrCode} size={18} className="text-primary" />
          <Text className="text-sm font-bold text-foreground">{t('settings.qrCodeTitle')}</Text>
        </View>
        <Text className="text-xs text-muted-foreground mb-3">{t('settings.qrCodeSub')}</Text>

        {/* Mode Selector Tabs */}
        <View className="flex-row gap-2 mb-4">
          {[
            { key: 'off', label: t('settings.qrModeDisabled') },
            { key: 'static', label: t('settings.qrModeStatic') },
            { key: 'upi', label: t('settings.qrModeUpi') },
          ].map((m) => (
            <Pressable
              key={m.key}
              onPress={() => handleQrModeChange(m.key as any)}
              className={cn(
                'flex-1 items-center justify-center rounded-xl border py-2.5 active:scale-95',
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

        {/* Content based on Mode */}
        {qrMode === 'static' && (
          <LogoPicker
            logoUri={qrImagePath}
            onLogoChange={handleQrImageChange}
            onLogoRemove={handleQrImageRemove}
            title={t('settings.qrUploadImage')}
            hideBorder
            onSaveFile={saveQrFile}
          />
        )}

        {qrMode === 'upi' && (
          <View>
            <View className="mb-3">
              <Text className="text-xs font-semibold text-foreground mb-1.5">{t('settings.qrUpiIdLabel')}</Text>
              <Input
                value={qrUpiId}
                onChangeText={setQrUpiId}
                placeholder={t('settings.qrUpiIdPlaceholder')}
                autoCapitalize="none"
                autoCorrect={false}
                className="rounded-xl border border-border px-3.5 py-2.5 text-sm font-mono"
              />
            </View>
            <View className="mb-3">
              <Text className="text-xs font-semibold text-foreground mb-1.5">{t('settings.qrPayeeNameLabel')}</Text>
              <Input
                value={qrPayeeName}
                onChangeText={setQrPayeeName}
                placeholder={t('settings.qrPayeeNamePlaceholder')}
                className="rounded-xl border border-border px-3.5 py-2.5 text-sm"
              />
            </View>
            {isQrDirty && (
              <Button onPress={saveUpiDetails} loading={savingQr} className="mt-2 rounded-2xl h-11 bg-primary active:opacity-90 shadow-sm">
                <Text className="font-semibold text-primary-foreground">{t('common.save')}</Text>
              </Button>
            )}
          </View>
        )}
      </Card>

      {/* Counter / Register Configuration Card */}
      <Card className="p-4 rounded-card bg-card border border-border mb-4 shadow-sm">
        <View className="flex-row items-center gap-2 mb-1">
          <Icon as={Layers} size={18} className="text-primary" />
          <Text className="text-sm font-bold text-foreground">{t('settings.counterRegister')}</Text>
        </View>
        <Text className="text-xs text-muted-foreground mb-3">{t('settings.counterRegisterSub')}</Text>

        {/* Counter Selection Tabs */}
        <View className="flex-row flex-wrap gap-2 mb-3">
          {[
            { num: 0, label: t('settings.singleCounter') },
            { num: 1, label: t('settings.counterNum', { num: 1 }) },
            { num: 2, label: t('settings.counterNum', { num: 2 }) },
            { num: 3, label: t('settings.counterNum', { num: 3 }) },
            { num: 4, label: t('settings.counterNum', { num: 4 }) },
            { num: 5, label: t('settings.counterNum', { num: 5 }) },
          ].map((item) => {
            const isSelected = counterNumber === item.num;
            return (
              <Pressable
                key={item.num}
                onPress={() => handleSelectCounter(item.num)}
                className={cn(
                  'px-3.5 py-2 rounded-xl border active:scale-95',
                  isSelected
                    ? 'border-primary bg-primary/10'
                    : 'border-border bg-card'
                )}
              >
                <Text
                  className={cn(
                    'text-xs font-bold',
                    isSelected ? 'text-primary' : 'text-muted-foreground'
                  )}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Live Invoice Preview Box */}
        <View className="rounded-xl border border-dashed border-primary/40 bg-primary/5 p-3 flex-row items-center justify-between">
          <View>
            <Text className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">
              {t('settings.counterPreview')}
            </Text>
            <Text className="text-sm font-extrabold text-foreground font-mono mt-0.5">
              {getInvoicePreview(counterNumber)}
            </Text>
          </View>
          <View className="h-7 px-2.5 rounded-full bg-primary/15 items-center justify-center">
            <Text className="text-[11px] font-bold text-primary">
              {counterNumber === 0
                ? t('settings.singleBadge')
                : t('settings.registerBadge', { num: counterNumber })}
            </Text>
          </View>
        </View>
      </Card>

      {/* Navigation Sub-Modules */}
      <Text className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground mb-2 px-1">
        {t('settings.hardwareAndSystem')}
      </Text>

      <View className="gap-2.5 mb-5">
        {/* Cashier Mode Switch Card */}
        <Card className="p-4 rounded-card bg-card border border-border flex-row items-center justify-between shadow-sm">
          <View className="flex-row items-center gap-3.5 flex-1 pr-3">
            <View className="h-10 w-10 rounded-xl bg-primary/10 items-center justify-center">
              <Icon as={UserCheck} size={20} className="text-primary" />
            </View>
            <View className="flex-1">
              <View className="flex-row items-center gap-2">
                <Text className="font-bold text-sm text-foreground">{t('settings.cashierMode')}</Text>
                <View className={cn(
                  'px-2 py-0.5 rounded-full',
                  isCashierMode ? 'bg-amber-500/20' : 'bg-emerald-500/20'
                )}>
                  <Text className={cn(
                    'text-[10px] font-extrabold',
                    isCashierMode ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'
                  )}>
                    {isCashierMode ? t('settings.cashierModeActiveBadge') : t('settings.ownerModeActiveBadge')}
                  </Text>
                </View>
              </View>
              <Text className="text-xs text-muted-foreground mt-0.5">{t('settings.cashierModeSub')}</Text>
            </View>
          </View>
          <Switch
            value={isCashierMode}
            onValueChange={handleToggleCashierMode}
            trackColor={{ false: '#767577', true: '#2563eb' }}
          />
        </Card>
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

      {/* Trial Status */}
      <TrialStatusCard />

      <OwnerPinModal
        visible={showCashierPinModal}
        onClose={() => setShowCashierPinModal(false)}
        onSuccess={() => {
          setCashierMode(false);
          showToast(t('settings.ownerModeActiveBadge'), 'success');
        }}
        title={t('settings.turnOffCashierMode')}
        subtitle={t('settings.turnOffCashierModeSub')}
      />

      <AlertModal
        visible={showPinRequiredModal}
        title={t('settings.cashierMode')}
        message={t('settings.ownerPinRequired')}
        type="warning"
        confirmText={t('settings.manageAppSecurity')}
        cancelText={t('common.cancel')}
        onConfirm={() => {
          setShowPinRequiredModal(false);
          router.push('/settings/set-pin');
        }}
        onCancel={() => setShowPinRequiredModal(false)}
      />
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
  title?: string;
  hideBorder?: boolean;
  onSaveFile?: (uri: string, mime?: string | null) => Promise<string>;
}

function LogoPicker({ logoUri, onLogoChange, onLogoRemove, title, hideBorder, onSaveFile }: LogoPickerProps) {
  const { t } = useTranslation();
  const showToast = useUiStore((s) => s.showToast);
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
          showToast(t('settings.logoTooLarge'), 'error');
          return;
        }

        const saveFn = onSaveFile ?? saveLogoFile;
        const savedPath = await saveFn(asset.uri, asset.mimeType);
        setImageError(false);
        await onLogoChange(savedPath);
      });
    } catch {
      showToast(t('settings.logoSaveFailed'), 'error');
    } finally {
      setPicking(false);
    }
  }

  function confirmRemove() {
    setShowRemoveModal(true);
  }

  return (
    <View className={cn(hideBorder ? 'mb-1' : 'mb-4 pb-4 border-b border-border')}>
      <AlertModal
        visible={showRemoveModal}
        title={title ?? t('settings.businessLogo')}
        message={t('settings.logoRemoveConfirm')}
        type="danger"
        confirmText={t('settings.removeLogo')}
        cancelText={t('common.cancel')}
        onConfirm={() => { setShowRemoveModal(false); onLogoRemove(); }}
        onCancel={() => setShowRemoveModal(false)}
      />
      <Text className="text-xs font-semibold text-foreground mb-0">
        {title ?? t('settings.businessLogo')}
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
              className={cn('flex-row items-center justify-between rounded-2xl p-3.5 border active:scale-[0.99]', isSelected ? 'border-primary bg-primary/10' : 'border-border bg-card',)}
            >
              <View className="flex-row items-center gap-3">
                <Text className="text-xl">{item.flag}</Text>
                <View>
                  <Text
                    className={cn('text-sm font-bold', isSelected ? 'text-primary' : 'text-foreground',)}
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
              className={cn('flex-1 p-3 rounded-2xl border items-center justify-center gap-1.5 active:scale-95', active ? 'border-primary bg-primary/10' : 'border-border bg-card')}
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

// ---------------------------------------------------------------------------
// Subscription & Trial Status Card
// ---------------------------------------------------------------------------
function TrialStatusCard() {
  const { data: trial, refetch } = useTrialStatus();
  const activateSubscription = useActivateSubscription();
  const syncSubscription = useSyncSubscription();
  const unlinkSubscription = useUnlinkSubscription();
  const showToast = useUiStore((s) => s.showToast);
  const { t } = useTranslation();

  const [showInput, setShowInput] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [showUnlinkModal, setShowUnlinkModal] = useState(false);

  if (!trial) return null;

  async function handleActivate(activationCodeToUse?: string) {
    setError('');
    const targetCode = (activationCodeToUse || code).trim().toUpperCase();
    if (!targetCode) {
      setError(t('trial.pleaseEnterCode'));
      return;
    }

    const result = await activateSubscription.mutateAsync(targetCode);
    if (result.success) {
      await refetch();
      setShowInput(false);
      setShowScanner(false);
      setCode('');
      showToast(
        result.subscription?.customerName
          ? `Activated for ${result.subscription.customerName}!`
          : t('trial.activatedSuccess'),
        'success'
      );
    } else {
      setError(result.error || t('trial.invalidCode'));
      showToast(result.error || t('trial.invalidCode'), 'error');
    }
  }


  async function handleSync() {
    const result = await syncSubscription.mutateAsync();
    if (result.success) {
      showToast(t('trial.syncedSuccess'), 'success');
    } else {
      showToast(result.error || t('trial.syncFailed'), 'error');
    }
  }

  function confirmUnlink() {
    setShowUnlinkModal(true);
  }

  const unlinkModal = (
    <AlertModal
      visible={showUnlinkModal}
      title={t('trial.unlinkDeviceTitle')}
      message={t('trial.unlinkDeviceConfirm')}
      type="danger"
      confirmText={t('trial.unlinkDeviceAction')}
      cancelText={t('common.cancel')}
      onConfirm={async () => {
        setShowUnlinkModal(false);
        await unlinkSubscription.mutateAsync();
        showToast(t('trial.deviceUnlinked'), 'info');
      }}
      onCancel={() => setShowUnlinkModal(false)}
    />
  );

  // 1. Cloud-Managed Active Subscription
  if (trial.isActivated && trial.isSubscription) {
    const expiresFormatted = trial.expiresAt
      ? trial.expiresAt.toLocaleDateString()
      : t('trial.statusActive');

    const daysText =
      trial.daysRemaining === 1
        ? t('trial.dayLeft', { days: 1 })
        : t('trial.daysLeft', { days: trial.daysRemaining });

    const intervalLabel = trial.interval
      ? trial.interval === 'lifetime'
        ? t('trial.lifetime')
        : trial.interval.toUpperCase()
      : t('trial.managed');

    return (
      <>
        <Card className="mt-5 p-4 rounded-card bg-primary/5 border border-primary/20 shadow-sm">
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-row items-center gap-2.5">
              <View className="h-9 w-9 rounded-xl bg-primary/15 items-center justify-center">
                <Icon as={ShieldCheck} size={18} className="text-primary" />
              </View>
              <View>
                <Text className="text-sm font-bold text-foreground">
                  {trial.customerName || t('trial.activeSubscription')}
                </Text>
                <Text className="text-[11px] text-muted-foreground">
                  {trial.planName || t('trial.cloudErp')} • {intervalLabel}
                </Text>
              </View>
            </View>
            <View className="px-2.5 py-1 rounded-full bg-primary/15 border border-primary/30">
              <Text className="text-[10px] font-bold text-primary">{t('trial.statusActive')}</Text>
            </View>
          </View>

          {/* Details Grid */}
          <View className="bg-card/70 rounded-2xl p-3 border border-border/60 gap-2 mb-3">
            <View className="flex-row justify-between items-center">
              <Text className="text-xs text-muted-foreground">{t('trial.validUntil')}</Text>
              <Text className="text-xs font-semibold text-foreground">
                {expiresFormatted} ({daysText})
              </Text>
            </View>
            {trial.activationCode && (
              <View className="flex-row justify-between items-center">
                <Text className="text-xs text-muted-foreground">{t('trial.activationCode')}</Text>
                <Text className="text-xs font-mono font-bold text-primary">
                  {trial.activationCode}
                </Text>
              </View>
            )}
            <View className="flex-row justify-between items-center">
              <Text className="text-xs text-muted-foreground">{t('trial.hardwareDeviceId')}</Text>
              <Text className="text-xs font-mono text-muted-foreground">
                {trial.deviceId}
              </Text>
            </View>
          </View>

          {/* Action Buttons */}
          <View className="flex-row gap-2">
            <Button
              variant="outline"
              onPress={handleSync}
              loading={syncSubscription.isPending}
              className="flex-1 rounded-xl h-9 text-xs border-primary/30"
            >
              <View className="flex-row items-center gap-1.5">
                <Icon as={RefreshCw} size={13} className="text-primary" />
                <Text className="text-xs font-bold text-primary">{t('trial.syncNow')}</Text>
              </View>
            </Button>

            <Button
              variant="outline"
              onPress={confirmUnlink}
              loading={unlinkSubscription.isPending}
              className="rounded-xl h-9 px-3 text-xs border-destructive/30"
            >
              <View className="flex-row items-center gap-1">
                <Icon as={Unlink} size={13} className="text-destructive" />
                <Text className="text-xs font-semibold text-destructive">{t('trial.unlink')}</Text>
              </View>
            </Button>
          </View>
        </Card>
        {unlinkModal}
      </>
    );
  }

  // 2. Legacy Key Activated
  if (trial.isActivated) {
    return (
      <>
        <Card className="mt-5 p-4 rounded-card bg-primary/5 border border-primary/20 shadow-sm">
          <View className="flex-row items-center justify-between mb-2">
            <View className="flex-row items-center gap-3">
              <View className="h-9 w-9 rounded-xl bg-primary/15 items-center justify-center">
                <Icon as={ShieldCheck} size={18} className="text-primary" />
              </View>
              <View>
                <Text className="text-sm font-bold text-primary">{t('trial.fullVersionActivated')}</Text>
                <Text className="text-xs text-muted-foreground">
                  {t('trial.deviceId')}: <Text className="font-mono font-bold">{trial.deviceId}</Text>
                </Text>
              </View>
            </View>
            <Button
              variant="outline"
              onPress={confirmUnlink}
              className="rounded-xl h-8 px-2.5 border-destructive/30"
            >
              <Icon as={Unlink} size={12} className="text-destructive" />
            </Button>
          </View>
        </Card>
        {unlinkModal}
      </>
    );
  }

  // 3. Unactivated / Trial / Expired
  const urgent = trial.daysRemaining <= 3;
  const daysText =
    trial.daysRemaining === 1
      ? t('trial.trialDaysLeft', { days: 1 })
      : t('trial.trialDaysLeftPlural', { days: trial.daysRemaining });

  return (
    <>
      <Card
        className={cn(
          'mt-5 p-4 rounded-card border shadow-sm',
          urgent ? 'bg-destructive/5 border-destructive/30' : 'bg-card border-border'
        )}
      >
        <View className="flex-row items-center gap-3 mb-3">
          <View
            className={cn(
              'h-10 w-10 rounded-xl items-center justify-center',
              urgent ? 'bg-destructive/15' : 'bg-muted'
            )}
          >
            <Icon as={Clock} size={20} className={urgent ? 'text-destructive' : 'text-muted-foreground'} />
          </View>
          <View className="flex-1">
            <Text className={cn('text-sm font-bold', urgent ? 'text-destructive' : 'text-foreground')}>
              {trial.isExpired ? t('trial.trialExpired') : daysText}
            </Text>
            <Text className="text-xs text-muted-foreground">
              {t('trial.deviceId')}:{' '}
              <Text className="font-mono font-bold text-foreground">{trial.deviceId}</Text>
            </Text>
          </View>
        </View>

        {!showInput ? (
          <View className="gap-2">
            <View className="flex-row gap-2">
              <Pressable
                onPress={() => setShowScanner(true)}
                className="flex-1 flex-row items-center justify-center gap-1.5 border border-primary bg-primary rounded-xl py-2.5 active:scale-[0.98]"
              >
                <Icon as={QrCode} size={15} className="text-primary-foreground" />
                <Text className="text-xs font-bold text-primary-foreground">{t('trial.scanQr')}</Text>
              </Pressable>

              <Pressable
                onPress={() => setShowInput(true)}
                className="flex-1 flex-row items-center justify-center gap-1.5 border border-primary/40 bg-primary/5 rounded-xl py-2.5 active:scale-[0.98]"
              >
                <Icon as={KeyRound} size={15} className="text-primary" />
                <Text className="text-xs font-bold text-primary">{t('trial.enterCode')}</Text>
              </Pressable>
            </View>

            <Pressable
              onPress={() => {
                const msg = encodeURIComponent(
                  t('trial.whatsappRequestMsg', { deviceId: trial.deviceId })
                );
                Linking.openURL(`https://wa.me/918590001067?text=${msg}`).catch(() =>
                  Linking.openURL(`tel:+918590001067`)
                );
              }}
              className="w-full flex-row items-center justify-center gap-1.5 border border-green-600/40 bg-green-600/10 rounded-xl py-2.5 active:scale-[0.98]"
            >
              <Icon as={MessageCircle} size={15} className="text-green-600" />
              <Text className="text-xs font-bold text-green-700 dark:text-green-400">
                {t('trial.requestKey')}
              </Text>
            </Pressable>
          </View>
        ) : (
          <View className="gap-2">
            <View className="border border-border rounded-xl overflow-hidden bg-background">
              <TextInput
                value={code}
                onChangeText={(txt) => {
                  setCode(txt.toUpperCase());
                  setError('');
                }}
                placeholder={t('trial.codePlaceholder')}
                placeholderTextColor="#888"
                autoCapitalize="characters"
                autoCorrect={false}
                className="px-3 py-2.5 text-sm font-mono tracking-wider text-foreground"
              />
            </View>
            {!!error && <Text className="text-xs text-destructive font-semibold px-1">{error}</Text>}
            <View className="flex-row gap-2">
              <Button
                variant="outline"
                onPress={() => {
                  setShowInput(false);
                  setCode('');
                  setError('');
                }}
                className="flex-1 rounded-xl h-9"
              >
                <Text className="text-xs font-bold text-foreground">{t('common.cancel')}</Text>
              </Button>
              <Button
                onPress={() => handleActivate()}
                loading={activateSubscription.isPending}
                className="flex-1 rounded-xl h-9 bg-primary"
              >
                <Text className="text-xs font-bold text-primary-foreground">{t('common.save')}</Text>
              </Button>
            </View>
          </View>
        )}

        <BarcodeScannerModal
          visible={showScanner}
          onClose={() => setShowScanner(false)}
          onScanned={(scanned) => handleActivate(scanned)}
        />
      </Card>
      {unlinkModal}
    </>
  );
}

