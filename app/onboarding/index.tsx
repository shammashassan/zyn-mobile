import * as React from 'react';
import { useState, useEffect } from 'react';
import {
  View,
  ScrollView,
  Pressable,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { router } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import {
  Store,
  QrCode,
  Sparkles,
  Database,
  ChevronRight,
  X,
  Globe,
  Camera,
  Layers,
  ArrowRight,
  KeyRound,
} from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { BarcodeScannerModal } from '@/components/shared/barcode-scanner-modal';
import { GoogleIcon } from '@/components/icons/GoogleIcon';
import { useTranslation } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import {
  useActivateSubscription,
  useActivateWithAccount,
  useActivateWithGoogle,
  useCompleteWorkspaceActivation,
} from '@/hooks/useTrial';
import {
  getDeviceId,
  type WorkspaceOption,
  type PendingAuthData,
} from '@/services/subscription.service';
import { WorkspaceSelectorModal } from '@/components/shared/workspace-selector-modal';
import { useUpdateSettings } from '@/hooks/useSettings';
import { SETTINGS_KEYS } from '@/repositories/settings.repo';
import { seedDefaultExpenseCategories } from '@/repositories/expense-categories.repo';
import { requestNotificationPermission } from '@/lib/notifications';
import { useQueryClient } from '@tanstack/react-query';
import { useUiStore } from '@/stores/uiStore';
import { withLockSuppression } from '@/stores/appLockStore';
import * as backupService from '@/services/backup.service';

export default function WelcomeScreen() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const updateSettings = useUpdateSettings();
  const showToast = useUiStore((s) => s.showToast);

  const activateSubscription = useActivateSubscription();
  const activateWithAccount = useActivateWithAccount();
  const activateWithGoogle = useActivateWithGoogle();
  const completeWorkspaceActivation = useCompleteWorkspaceActivation();

  const [deviceId, setDeviceId] = useState<string>('...');
  const [modalVisible, setModalVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<'account' | 'code'>('code');

  // Multi-workspace selection state
  const [workspaces, setWorkspaces] = useState<WorkspaceOption[]>([]);
  const [pendingAuth, setPendingAuth] = useState<PendingAuthData | null>(null);
  const [showWorkspaceModal, setShowWorkspaceModal] = useState(false);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | undefined>();

  // Account login fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedCounter, setSelectedCounter] = useState(0); // 0 = Single, 1 = C1, 2 = C2, etc.

  // Code activation fields
  const [code, setCode] = useState('');
  const [scannerVisible, setScannerVisible] = useState(false);

  // Common server URL & error handling
  const [serverUrl, setServerUrl] = useState('');
  const [showServerInput, setShowServerInput] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [restoring, setRestoring] = useState(false);

  useEffect(() => {
    getDeviceId().then(setDeviceId).catch(() => {});
  }, []);

  function openAccountSignIn() {
    setActiveTab('account');
    setError('');
    setModalVisible(true);
  }

  function openCodeActivation() {
    setActiveTab('code');
    setError('');
    setModalVisible(true);
  }

  async function handleProvisionAndEnter(customerName?: string, customerPhone?: string) {
    await updateSettings.mutateAsync({
      [SETTINGS_KEYS.businessName]: customerName || t('welcome.title'),
      [SETTINGS_KEYS.phone]: customerPhone || '',
      [SETTINGS_KEYS.counterNumber]: String(selectedCounter),
      [SETTINGS_KEYS.onboardingComplete]: 'true',
    });
    await seedDefaultExpenseCategories();
    await requestNotificationPermission();
    await queryClient.invalidateQueries();

    showToast(t('welcome.setupSuccess'), 'success');
    setModalVisible(false);
    router.replace('/(tabs)');
  }

  async function handleGoogleSubmit() {
    setError('');
    setGoogleLoading(true);
    try {
      const result = await activateWithGoogle.mutateAsync();
      if (result.requiresWorkspaceSelection && result.workspaces && result.pendingAuth) {
        setWorkspaces(result.workspaces);
        setPendingAuth(result.pendingAuth);
        setModalVisible(false);
        setShowWorkspaceModal(true);
        return;
      }

      if (result.success) {
        await handleProvisionAndEnter(
          result.subscription?.customerName,
          result.subscription?.customerPhone
        );
      } else {
        const errorMsg = result.error || 'Google connection could not be completed';
        setError(errorMsg);
        showToast(errorMsg, 'error');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setGoogleLoading(false);
    }
  }

  async function handleAccountSubmit() {
    setError('');
    if (!email.trim() || !password.trim()) {
      setError(t('trial.enterEmailPassword'));
      return;
    }

    setSubmitting(true);
    try {
      const result = await activateWithAccount.mutateAsync({
        email: email.trim(),
        password,
        serverUrl: serverUrl.trim() || undefined,
        counterNumber: selectedCounter || undefined,
      });

      if (result.requiresWorkspaceSelection && result.workspaces && result.pendingAuth) {
        setWorkspaces(result.workspaces);
        setPendingAuth(result.pendingAuth);
        setModalVisible(false);
        setShowWorkspaceModal(true);
        return;
      }

      if (result.success) {
        await handleProvisionAndEnter(
          result.subscription?.customerName,
          result.subscription?.customerPhone
        );
      } else {
        setError(result.error || t('trial.accountActivationFailed'));
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t('trial.accountActivationFailed'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSelectWorkspace(ws: WorkspaceOption) {
    if (!pendingAuth) return;
    setSelectedWorkspaceId(ws.organizationId);
    setWorkspaceLoading(true);
    try {
      const result = await completeWorkspaceActivation.mutateAsync({
        pendingAuth,
        organizationId: ws.organizationId,
      });

      if (result.success && result.subscription) {
        setShowWorkspaceModal(false);
        await handleProvisionAndEnter(
          result.subscription.customerName,
          result.subscription.customerPhone
        );
      } else {
        showToast(result.error || 'Failed to connect workspace.', 'error');
      }
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Workspace connection failed.', 'error');
    } finally {
      setWorkspaceLoading(false);
    }
  }

  async function handleCodeSubmit(codeToUse?: string) {
    const targetCode = (codeToUse || code).trim();
    setError('');
    if (!targetCode) {
      setError(t('trial.pleaseEnterCode'));
      return;
    }

    setSubmitting(true);
    try {
      const result = await activateSubscription.mutateAsync({
        code: targetCode,
        serverUrl: serverUrl.trim() || undefined,
      });

      if (result.success) {
        await handleProvisionAndEnter(
          result.subscription?.customerName,
          result.subscription?.customerPhone
        );
      } else {
        setError(result.error || t('trial.invalidCode'));
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t('trial.invalidCode'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRestoreBackup() {
    try {
      const result = await withLockSuppression(() =>
        DocumentPicker.getDocumentAsync({ type: 'application/json', copyToCacheDirectory: true })
      );
      if (result.canceled || !result.assets[0]?.uri) return;

      setRestoring(true);
      const uri = result.assets[0].uri;
      const content = await FileSystem.readAsStringAsync(uri, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      const backupData = JSON.parse(content);
      if (!backupService.validateBackup(backupData)) {
        throw new Error('Invalid backup schema');
      }
      await backupService.restoreBackup(backupData);

      await queryClient.invalidateQueries();
      showToast(t('welcome.setupSuccess'), 'success');
      router.replace('/(tabs)');
    } catch {
      setError(t('welcome.invalidBackupFile'));
      showToast(t('welcome.invalidBackupFile'), 'error');
    } finally {
      setRestoring(false);
    }
  }

  return (
    <Screen>
      <ScrollView
        contentContainerClassName="px-5 py-6 justify-between flex-grow"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Top Hero Branding */}
        <View className="items-center mt-2 mb-6">
          <View className="w-16 h-16 rounded-2xl bg-primary/10 border-2 border-primary/20 items-center justify-center mb-3 shadow-sm">
            <Icon as={Store} size={30} className="text-primary" />
          </View>

          <View className="flex-row items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 mb-2">
            <Icon as={Layers} size={12} className="text-primary" />
            <Text className="text-[10px] font-black tracking-widest text-primary uppercase">
              {t('welcome.tagline')}
            </Text>
          </View>

          <Text className="text-2xl font-black text-foreground text-center mb-1">
            {t('welcome.title')}
          </Text>
          <Text className="text-xs text-muted-foreground text-center max-w-[280px]">
            {t('welcome.subtitle')}
          </Text>
        </View>

        {/* Action Gateway Options */}
        <View className="gap-3.5 mb-6">
          {/* PRIMARY OPTION 1: Continue with Google (Clean & Fast) */}
          <Pressable
            onPress={handleGoogleSubmit}
            disabled={googleLoading}
            className="active:scale-[0.98] transition-transform"
          >
            <Card className="p-4 rounded-2xl bg-card border-2 border-primary/40 shadow-sm flex-row items-center gap-3.5">
              <View className="w-12 h-12 rounded-xl bg-background border border-border items-center justify-center shadow-xs">
                {googleLoading ? (
                  <ActivityIndicator size="small" />
                ) : (
                  <GoogleIcon size={22} />
                )}
              </View>
              <View className="flex-1">
                <View className="flex-row items-center gap-2">
                  <Text className="text-sm font-black text-foreground">
                    {t('welcome.continueWithGoogle')}
                  </Text>
                  <View className="px-2 py-0.5 rounded-full bg-primary/20">
                    <Text className="text-[9px] font-extrabold text-primary">ONE-TAP</Text>
                  </View>
                </View>
                <Text className="text-xs text-muted-foreground mt-0.5">
                  {t('welcome.continueWithGoogleSub')}
                </Text>
              </View>
              <Icon as={ChevronRight} size={18} className="text-primary" />
            </Card>
          </Pressable>

          {/* TWO QUICK CONNECT OPTIONS: Scan QR Code & Manual Code */}
          <View className="flex-row gap-3">
            {/* 1. Instant Camera Scan QR */}
            <Pressable
              onPress={() => setScannerVisible(true)}
              className="flex-1 active:scale-[0.98] transition-transform"
            >
              <Card className="p-3.5 rounded-2xl bg-card border border-border shadow-xs flex-col justify-between h-28">
                <View className="w-10 h-10 rounded-xl bg-blue-500/10 items-center justify-center">
                  <Icon as={Camera} size={20} className="text-blue-500" />
                </View>
                <View>
                  <Text className="text-xs font-black text-foreground">
                    {t('welcome.scanQrCode')}
                  </Text>
                  <Text className="text-[10px] text-muted-foreground mt-0.5" numberOfLines={1}>
                    {t('welcome.scanQrCodeSub')}
                  </Text>
                </View>
              </Card>
            </Pressable>

            {/* 2. Manual Pairing / License Code */}
            <Pressable
              onPress={openCodeActivation}
              className="flex-1 active:scale-[0.98] transition-transform"
            >
              <Card className="p-3.5 rounded-2xl bg-card border border-border shadow-xs flex-col justify-between h-28">
                <View className="w-10 h-10 rounded-xl bg-violet-500/10 items-center justify-center">
                  <Icon as={KeyRound} size={20} className="text-violet-500" />
                </View>
                <View>
                  <Text className="text-xs font-black text-foreground">
                    {t('welcome.enterManualCode')}
                  </Text>
                  <Text className="text-[10px] text-muted-foreground mt-0.5" numberOfLines={1}>
                    {t('welcome.enterManualCodeSub')}
                  </Text>
                </View>
              </Card>
            </Pressable>
          </View>

          {/* Divider */}
          <View className="flex-row items-center gap-2 my-1 px-1">
            <View className="flex-1 h-px bg-border/60" />
            <Text className="text-[10px] font-bold text-muted-foreground tracking-wider uppercase">
              {t('welcome.orContinueWith')}
            </Text>
            <View className="flex-1 h-px bg-border/60" />
          </View>

          {/* Option: Email & Password Store Login */}
          <Pressable
            onPress={openAccountSignIn}
            className="active:scale-[0.99] transition-transform"
          >
            <Card className="p-3.5 rounded-2xl bg-card/70 border border-border/80 flex-row items-center gap-3">
              <View className="w-10 h-10 rounded-xl bg-muted items-center justify-center">
                <Icon as={Store} size={18} className="text-foreground" />
              </View>
              <View className="flex-1">
                <Text className="text-xs font-bold text-foreground">
                  {t('welcome.signInAccount')}
                </Text>
                <Text className="text-[11px] text-muted-foreground mt-0.5">
                  {t('welcome.signInAccountSub')}
                </Text>
              </View>
              <Icon as={ChevronRight} size={16} className="text-muted-foreground" />
            </Card>
          </Pressable>

          {/* Option: 10-Day Local Free Trial */}
          <Pressable
            onPress={() => router.push('/onboarding/step-1')}
            className="active:scale-[0.99] transition-transform"
          >
            <Card className="p-3.5 rounded-2xl bg-card/70 border border-border/80 flex-row items-center gap-3">
              <View className="w-10 h-10 rounded-xl bg-amber-500/10 items-center justify-center">
                <Icon as={Sparkles} size={18} className="text-amber-500" />
              </View>
              <View className="flex-1">
                <View className="flex-row items-center gap-1.5">
                  <Text className="text-xs font-bold text-foreground">
                    {t('welcome.startTrial')}
                  </Text>
                  <View className="px-1.5 py-0.2 rounded-full bg-amber-500/15">
                    <Text className="text-[8px] font-extrabold text-amber-500">OFFLINE</Text>
                  </View>
                </View>
                <Text className="text-[11px] text-muted-foreground mt-0.5">
                  {t('welcome.startTrialSub')}
                </Text>
              </View>
              <Icon as={ArrowRight} size={16} className="text-muted-foreground" />
            </Card>
          </Pressable>

          {/* Option: Restore Backup */}
          <Pressable
            onPress={handleRestoreBackup}
            disabled={restoring}
            className="active:scale-[0.99] transition-transform"
          >
            <Card className="p-3.5 rounded-2xl bg-card/50 border border-border/60 flex-row items-center gap-3">
              <View className="w-10 h-10 rounded-xl bg-muted items-center justify-center">
                {restoring ? (
                  <ActivityIndicator size="small" />
                ) : (
                  <Icon as={Database} size={18} className="text-muted-foreground" />
                )}
              </View>
              <View className="flex-1">
                <Text className="text-xs font-semibold text-foreground">
                  {t('welcome.restoreBackup')}
                </Text>
                <Text className="text-[11px] text-muted-foreground mt-0.5">
                  {t('welcome.restoreBackupSub')}
                </Text>
              </View>
              <Icon as={ChevronRight} size={16} className="text-muted-foreground" />
            </Card>
          </Pressable>
        </View>

        {/* Footer Hardware Device ID Info */}
        <View className="items-center py-2">
          <Text className="text-[11px] text-muted-foreground font-mono">
            {t('trial.deviceId')}: <Text className="font-bold text-foreground">{deviceId}</Text>
          </Text>
        </View>
      </ScrollView>

      {/* Slide-Up / Modal Activation Form */}
      {modalVisible && (
        <View className="absolute inset-0 bg-black/60 justify-end" style={{ zIndex: 100 }}>
          <Pressable
            className="flex-1"
            onPress={() => !submitting && setModalVisible(false)}
          />
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            className="bg-card rounded-t-3xl p-6 pb-10 border-t border-border shadow-2xl"
          >
            {/* Sheet Header */}
            <View className="flex-row items-center justify-between mb-4">
              <View>
                <Text className="text-base font-black text-foreground">
                  {activeTab === 'code'
                    ? t('welcome.enterManualCode')
                    : t('welcome.signInAccount')}
                </Text>
                <Text className="text-[11px] text-muted-foreground font-mono">
                  {t('trial.deviceId')}: <Text className="font-bold text-primary">{deviceId}</Text>
                </Text>
              </View>
              <Pressable
                onPress={() => !submitting && setModalVisible(false)}
                className="w-8 h-8 rounded-full bg-muted items-center justify-center active:scale-90"
              >
                <Icon as={X} size={16} className="text-foreground" />
              </Pressable>
            </View>

            {/* Error Message */}
            {Boolean(error) && (
              <View className="p-3 rounded-xl bg-destructive/10 border border-destructive/30 mb-3">
                <Text className="text-xs text-destructive text-center font-medium">{error}</Text>
              </View>
            )}

            {/* SHEET 1: Manual Code Activation */}
            {activeTab === 'code' && (
              <View className="gap-3">
                <Text className="text-xs text-muted-foreground">
                  Enter the 6-digit pairing code shown in your client portal or activation receipt.
                </Text>

                <View className="border border-border rounded-2xl overflow-hidden bg-background">
                  <TextInput
                    value={code}
                    onChangeText={(txt) => {
                      setCode(txt.toUpperCase());
                      setError('');
                    }}
                    placeholder="e.g. ZYN-PAIR-A1B2C3"
                    placeholderTextColor="#888"
                    autoCapitalize="characters"
                    autoCorrect={false}
                    className="px-4 py-3.5 text-base font-mono font-bold tracking-widest text-center text-foreground"
                  />
                </View>

                {/* Optional discreet server address for custom setups */}
                <Pressable
                  onPress={() => setShowServerInput(!showServerInput)}
                  className="flex-row items-center gap-1.5 px-1 mt-0.5"
                >
                  <Icon as={Globe} size={12} className="text-muted-foreground" />
                  <Text className="text-[10px] text-muted-foreground underline">
                    {showServerInput
                      ? t('trial.hideServerAddress')
                      : t('trial.customServerAddress')}
                  </Text>
                </Pressable>

                {showServerInput && (
                  <View className="border border-border rounded-2xl overflow-hidden bg-background">
                    <TextInput
                      value={serverUrl}
                      onChangeText={setServerUrl}
                      placeholder="https://dashboard.example.com"
                      placeholderTextColor="#888"
                      autoCapitalize="none"
                      autoCorrect={false}
                      keyboardType="url"
                      className="px-4 py-2.5 text-xs font-mono text-foreground"
                    />
                  </View>
                )}

                <Button
                  onPress={() => handleCodeSubmit()}
                  disabled={submitting}
                  className="h-12 rounded-2xl bg-primary mt-2 flex-row items-center justify-center gap-2"
                >
                  {submitting ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <Text className="text-sm font-bold text-primary-foreground">
                      {t('trial.activate')}
                    </Text>
                  )}
                </Button>
              </View>
            )}

            {/* SHEET 2: Store Account Email / Password */}
            {activeTab === 'account' && (
              <View className="gap-3">
                <View className="border border-border rounded-2xl overflow-hidden bg-background">
                  <TextInput
                    value={email}
                    onChangeText={(txt) => {
                      setEmail(txt);
                      setError('');
                    }}
                    placeholder={t('trial.emailPlaceholder')}
                    placeholderTextColor="#888"
                    autoCapitalize="none"
                    keyboardType="email-address"
                    autoCorrect={false}
                    className="px-4 py-3 text-sm text-foreground"
                  />
                </View>

                <View className="border border-border rounded-2xl overflow-hidden bg-background">
                  <TextInput
                    value={password}
                    onChangeText={(txt) => {
                      setPassword(txt);
                      setError('');
                    }}
                    placeholder={t('trial.passwordPlaceholder')}
                    placeholderTextColor="#888"
                    secureTextEntry
                    autoCapitalize="none"
                    autoCorrect={false}
                    className="px-4 py-3 text-sm text-foreground"
                  />
                </View>

                {/* Counter Selector */}
                <View className="my-1">
                  <Text className="text-[11px] font-semibold text-muted-foreground mb-1.5 px-1">
                    {t('welcome.selectRegister')}
                  </Text>
                  <View className="flex-row gap-1.5">
                    {[
                      { num: 0, label: t('settings.singleCounter') },
                      { num: 1, label: t('settings.counterNum', { num: 1 }) },
                      { num: 2, label: t('settings.counterNum', { num: 2 }) },
                      { num: 3, label: t('settings.counterNum', { num: 3 }) },
                    ].map((item) => (
                      <Pressable
                        key={item.num}
                        onPress={() => setSelectedCounter(item.num)}
                        className={cn(
                          'flex-1 py-2 rounded-xl border items-center justify-center',
                          selectedCounter === item.num
                            ? 'border-primary bg-primary/10'
                            : 'border-border bg-background'
                        )}
                      >
                        <Text
                          className={cn(
                            'text-[10px] font-bold',
                            selectedCounter === item.num ? 'text-primary' : 'text-muted-foreground'
                          )}
                          numberOfLines={1}
                        >
                          {item.label}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>

                {/* Optional Server URL */}
                <Pressable
                  onPress={() => setShowServerInput(!showServerInput)}
                  className="flex-row items-center gap-1.5 px-1 mt-0.5"
                >
                  <Icon as={Globe} size={12} className="text-muted-foreground" />
                  <Text className="text-[10px] text-muted-foreground underline">
                    {showServerInput
                      ? t('trial.hideServerAddress')
                      : t('trial.customServerAddress')}
                  </Text>
                </Pressable>

                {showServerInput && (
                  <View className="border border-border rounded-2xl overflow-hidden bg-background">
                    <TextInput
                      value={serverUrl}
                      onChangeText={setServerUrl}
                      placeholder="https://dashboard.example.com"
                      placeholderTextColor="#888"
                      autoCapitalize="none"
                      autoCorrect={false}
                      keyboardType="url"
                      className="px-4 py-2.5 text-xs font-mono text-foreground"
                    />
                  </View>
                )}

                <Button
                  onPress={handleAccountSubmit}
                  disabled={submitting}
                  className="h-12 rounded-2xl bg-primary mt-2 flex-row items-center justify-center gap-2"
                >
                  {submitting ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <Text className="text-sm font-bold text-primary-foreground">
                      {t('trial.signInAndActivate')}
                    </Text>
                  )}
                </Button>
              </View>
            )}
          </KeyboardAvoidingView>
        </View>
      )}

      {/* Barcode / QR Scanner Modal (Direct Scan) */}
      <BarcodeScannerModal
        visible={scannerVisible}
        mode="qr"
        title="Scan Pairing QR Code"
        onClose={() => setScannerVisible(false)}
        onScanned={(scannedCode) => {
          setScannerVisible(false);
          handleCodeSubmit(scannedCode.trim());
        }}
      />

      {/* Multi-Workspace Selector Sheet */}
      <WorkspaceSelectorModal
        visible={showWorkspaceModal}
        workspaces={workspaces}
        accountEmail={pendingAuth?.email || pendingAuth?.googleEmail}
        loading={workspaceLoading}
        selectedWorkspaceId={selectedWorkspaceId}
        onSelectWorkspace={handleSelectWorkspace}
        onClose={() => {
          setShowWorkspaceModal(false);
          setPendingAuth(null);
        }}
      />
    </Screen>
  );
}
