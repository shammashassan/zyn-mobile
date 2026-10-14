import * as React from 'react';
import { useState } from 'react';
import {
  View,
  ScrollView,
  Pressable,
  TextInput,
  Linking,
  Clipboard,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { router } from 'expo-router';
import {
  ShieldCheck,
  Building2,
  Clock,
  KeyRound,
  QrCode,
  RefreshCw,
  LogOut,
  Copy,
  CheckCircle2,
  MessageCircle,
  AlertTriangle,
  Mail,
  Lock,
  Globe,
  X,
  ChevronRight,
} from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { PageHeader } from '@/components/shared/page-header';
import { AlertModal } from '@/components/shared/alert-modal';
import { OwnerPinModal } from '@/components/shared/owner-pin-modal';
import { BarcodeScannerModal } from '@/components/shared/barcode-scanner-modal';
import { GoogleIcon } from '@/components/icons/GoogleIcon';
import {
  useTrialStatus,
  useActivateSubscription,
  useActivateWithAccount,
  useActivateWithGoogle,
  useCompleteWorkspaceActivation,
  useSyncSubscription,
  useUnlinkSubscription,
} from '@/hooks/useTrial';
import {
  type WorkspaceOption,
  type PendingAuthData,
} from '@/services/subscription.service';
import { WorkspaceSelectorModal } from '@/components/shared/workspace-selector-modal';
import { hasPinSet } from '@/services/auth.service';
import * as backupService from '@/services/backup.service';
import { useUiStore } from '@/stores/uiStore';
import { useTranslation } from '@/lib/i18n';
import { useQueryClient } from '@tanstack/react-query';
import { cn } from '@/lib/utils';

export default function AccountSettingsScreen() {
  const { data: trial, refetch } = useTrialStatus();
  const activateSubscription = useActivateSubscription();
  const activateWithAccount = useActivateWithAccount();
  const activateWithGoogle = useActivateWithGoogle();
  const completeWorkspaceActivation = useCompleteWorkspaceActivation();
  const syncSubscription = useSyncSubscription();
  const unlinkSubscription = useUnlinkSubscription();
  const showToast = useUiStore((s) => s.showToast);
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  // Multi-workspace selection state
  const [workspaces, setWorkspaces] = useState<WorkspaceOption[]>([]);
  const [pendingAuth, setPendingAuth] = useState<PendingAuthData | null>(null);
  const [showWorkspaceModal, setShowWorkspaceModal] = useState(false);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | undefined>();

  // Dialog & Form states
  const [showCodeInput, setShowCodeInput] = useState(false);
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');

  // Account login state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [serverUrl, setServerUrl] = useState('');
  const [showServerInput, setShowServerInput] = useState(false);
  const [accountSubmitting, setAccountSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  // Sign out confirmation states
  const [showSignOutConfirmModal, setShowSignOutConfirmModal] = useState(false);
  const [showOwnerPinModal, setShowOwnerPinModal] = useState(false);

  if (!trial) return null;

  async function handleActivate(activationInput?: string) {
    setError('');
    const raw = (activationInput || code).trim();
    if (!raw) {
      setError(t('trial.pleaseEnterCode'));
      return;
    }

    // Do NOT uppercase raw JSON strings to preserve URL casing!
    const targetCode = raw.startsWith('{') ? raw : raw.toUpperCase();
    const result = await activateSubscription.mutateAsync(targetCode);

    if (result.success) {
      await refetch();
      setShowCodeInput(false);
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

  async function handleAccountSignIn() {
    setError('');
    if (!email.trim() || !password.trim()) {
      setError(t('trial.enterEmailPassword'));
      return;
    }

    setAccountSubmitting(true);
    try {
      const result = await activateWithAccount.mutateAsync({
        email: email.trim(),
        password,
        serverUrl: serverUrl.trim() || undefined,
      });

      if (result.requiresWorkspaceSelection && result.workspaces && result.pendingAuth) {
        setWorkspaces(result.workspaces);
        setPendingAuth(result.pendingAuth);
        setShowAccountModal(false);
        setShowWorkspaceModal(true);
        return;
      }

      if (result.success) {
        await refetch();
        setShowAccountModal(false);
        setEmail('');
        setPassword('');
        showToast(
          result.subscription?.customerName
            ? `Signed in to ${result.subscription.customerName}!`
            : t('welcome.setupSuccess'),
          'success'
        );
      } else {
        setError(result.error || t('trial.accountActivationFailed'));
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t('trial.accountActivationFailed'));
    } finally {
      setAccountSubmitting(false);
    }
  }

  async function handleGoogleSignIn() {
    setError('');
    setGoogleLoading(true);
    try {
      const result = await activateWithGoogle.mutateAsync();
      if (result.requiresWorkspaceSelection && result.workspaces && result.pendingAuth) {
        setWorkspaces(result.workspaces);
        setPendingAuth(result.pendingAuth);
        setShowWorkspaceModal(true);
        return;
      }

      if (result.success) {
        await refetch();
        showToast(
          result.subscription?.customerName
            ? `Connected to ${result.subscription.customerName}!`
            : t('welcome.setupSuccess'),
          'success'
        );
      } else {
        const errorMsg = result.error || t('trial.accountActivationFailed');
        setError(errorMsg);
        showToast(errorMsg, 'error');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t('trial.accountActivationFailed');
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setGoogleLoading(false);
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
        await refetch();
        showToast(
          result.subscription.customerName
            ? `Connected to ${result.subscription.customerName}!`
            : t('welcome.setupSuccess'),
          'success'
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

  async function handleSync() {
    const result = await syncSubscription.mutateAsync();
    if (result.success) {
      showToast(t('trial.syncedSuccess'), 'success');
      await refetch();
    } else {
      showToast(result.error || t('trial.syncFailed'), 'error');
    }
  }

  async function initiateSignOut() {
    const hasPin = await hasPinSet();
    if (hasPin) {
      setShowOwnerPinModal(true);
    } else {
      setShowSignOutConfirmModal(true);
    }
  }

  async function executeSignOut() {
    setShowSignOutConfirmModal(false);
    try {
      // 0. Auto-export local backup snapshot before unlinking to guarantee zero data loss
      try {
        await backupService.exportBackup();
      } catch (backupErr) {
        console.warn('Auto backup before signout failed:', backupErr);
      }
      // 1. Release hardware device session on backend and clear local keys
      await unlinkSubscription.mutateAsync('user_manual');
      // 2. Wipe query caches
      queryClient.clear();
      showToast(t('settings.signedOutOfCloud'), 'info');
      // 3. Eject user from app shell directly to onboarding/login gateway
      router.replace('/onboarding');
    } catch {
      showToast(t('settings.signedOutOfCloud'), 'info');
      router.replace('/onboarding');
    }
  }

  function copyDeviceId() {
    if (trial?.deviceId) {
      Clipboard.setString(trial.deviceId);
      showToast(t('settings.hardwareUuidCopied'), 'success');
    }
  }

  const isConnected = trial.isActivated && trial.isSubscription;

  return (
    <Screen>
      <PageHeader
        title={t('settings.account')}
        subtitle={
          isConnected
            ? t('settings.connectedCloudSubtitle')
            : t('settings.evaluationSubtitle')
        }
        showBack
      />

      <ScrollView
        className="flex-1 px-4"
        contentContainerStyle={{ paddingBottom: 60 }}
        showsVerticalScrollIndicator={false}
      >
        {/* ── STATE 1: Connected Cloud Subscription ── */}
        {isConnected ? (
          <View className="mt-1">
            <Card className="p-4 rounded-card bg-emerald-500/5 border border-emerald-500/20 shadow-sm mb-4">
              <View className="flex-row items-center justify-between mb-3">
                <View className="flex-row items-center gap-3">
                  <View className="h-10 w-10 rounded-xl bg-emerald-500/15 items-center justify-center shrink-0">
                    <Icon as={ShieldCheck} size={20} className="text-emerald-500" />
                  </View>
                  <View>
                    <Text className="text-base font-bold text-foreground">
                      {trial.customerName || t('settings.connectedStore')}
                    </Text>
                    <Text className="text-xs text-muted-foreground">
                      {trial.planName || t('trial.storeSubscription')} • {(trial.interval || 'Active').toUpperCase()}
                    </Text>
                  </View>
                </View>
                <View className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30">
                  <Text className="text-[10px] font-black text-emerald-600 dark:text-emerald-400">
                    {t('settings.activeBadge')}
                  </Text>
                </View>
              </View>

              <View className="bg-card rounded-xl p-3.5 border border-border/60 gap-2.5 mb-3">
                <View className="flex-row justify-between items-center">
                  <Text className="text-xs text-muted-foreground">{t('settings.billingExpiry')}</Text>
                  <Text className="text-xs font-semibold text-foreground">
                    {trial.expiresAt ? trial.expiresAt.toLocaleDateString() : 'N/A'}{' '}
                    <Text className="text-muted-foreground">({t('settings.daysLeftCount', { days: trial.daysRemaining })})</Text>
                  </Text>
                </View>

                {trial.accountEmail && (
                  <View className="flex-row justify-between items-center">
                    <Text className="text-xs text-muted-foreground">{t('settings.accountEmail')}</Text>
                    <Text className="text-xs font-medium text-foreground">
                      {trial.accountEmail}
                    </Text>
                  </View>
                )}

                {trial.activationCode && (
                  <View className="flex-row justify-between items-center">
                    <Text className="text-xs text-muted-foreground">{t('settings.activationKey')}</Text>
                    <Text className="text-xs font-mono font-bold text-primary">
                      {trial.activationCode}
                    </Text>
                  </View>
                )}

                <View className="flex-row justify-between items-center">
                  <Text className="text-xs text-muted-foreground">{t('settings.hardwareTerminalUuid')}</Text>
                  <Pressable onPress={copyDeviceId} className="flex-row items-center gap-1 active:opacity-70">
                    <Text className="text-xs font-mono font-bold text-foreground">
                      {trial.deviceId}
                    </Text>
                    <Icon as={Copy} size={12} className="text-muted-foreground" />
                  </Pressable>
                </View>
              </View>

              {/* Action Buttons: Sync & Sign Out */}
              <View className="flex-row gap-2.5">
                <Button
                  variant="outline"
                  onPress={handleSync}
                  loading={syncSubscription.isPending}
                  className="flex-1 rounded-2xl h-11 border-primary/30"
                >
                  <View className="flex-row items-center gap-1.5">
                    <Icon as={RefreshCw} size={14} className="text-primary" />
                    <Text className="text-xs font-bold text-primary">
                      {t('trial.syncNow')}
                    </Text>
                  </View>
                </Button>

                <Button
                  variant="outline"
                  onPress={initiateSignOut}
                  loading={unlinkSubscription.isPending}
                  className="rounded-2xl h-11 px-4 border-destructive/30 bg-destructive/5"
                >
                  <View className="flex-row items-center gap-1.5">
                    <Icon as={LogOut} size={14} className="text-destructive" />
                    <Text className="text-xs font-bold text-destructive">
                      {t('settings.signOut')}
                    </Text>
                  </View>
                </Button>
              </View>
            </Card>
          </View>
        ) : (
          /* ── STATE 2: Unlinked / Offline Evaluation State ── */
          <View className="mt-1">
            <Card
              className={cn(
                'p-4 rounded-card border shadow-sm mb-4',
                trial.daysRemaining <= 3
                  ? 'bg-destructive/5 border-destructive/30'
                  : 'bg-card border-border'
              )}
            >
              <View className="flex-row items-center gap-3.5 mb-3">
                <View
                  className={cn(
                    'h-10 w-10 rounded-xl items-center justify-center shrink-0',
                    trial.daysRemaining <= 3 ? 'bg-destructive/15' : 'bg-primary/10'
                  )}
                >
                  <Icon
                    as={Clock}
                    size={20}
                    className={trial.daysRemaining <= 3 ? 'text-destructive' : 'text-primary'}
                  />
                </View>
                <View className="flex-1">
                  <Text
                    className={cn(
                      'text-base font-bold',
                      trial.daysRemaining <= 3 ? 'text-destructive' : 'text-foreground'
                    )}
                  >
                    {trial.isExpired
                      ? t('settings.offlineTrialExpired')
                      : t('settings.offlineTrialActive', { days: trial.daysRemaining })}
                  </Text>
                  <Text className="text-xs text-muted-foreground mt-0.5">
                    {t('settings.offlineStandaloneDesc')}
                  </Text>
                </View>
              </View>

              <View className="p-3 bg-muted/40 rounded-xl border border-border/60 mb-4 flex-row items-center justify-between">
                <Text className="text-xs text-muted-foreground">{t('settings.hardwareTerminalUuid')}</Text>
                <Pressable onPress={copyDeviceId} className="flex-row items-center gap-1 active:opacity-70">
                  <Text className="text-xs font-mono font-bold text-foreground">
                    {trial.deviceId}
                  </Text>
                  <Icon as={Copy} size={12} className="text-muted-foreground" />
                </Pressable>
              </View>

              {/* Comprehensive Authentication Gateway */}
              <View className="gap-2.5">
                {/* 1. One-Tap Google Sign-In */}
                <Pressable
                  onPress={handleGoogleSignIn}
                  disabled={googleLoading}
                  className="w-full flex-row items-center justify-center gap-2.5 border-2 border-primary/40 bg-background rounded-2xl py-3 shadow-xs active:scale-[0.98]"
                >
                  {googleLoading ? (
                    <ActivityIndicator size="small" />
                  ) : (
                    <GoogleIcon size={18} />
                  )}
                  <Text className="text-xs font-black text-foreground">
                    {t('welcome.continueWithGoogle')}
                  </Text>
                </Pressable>

                {/* 2. Store Account (Email & Password) Sign-In */}
                <Pressable
                  onPress={() => {
                    setError('');
                    setShowAccountModal(true);
                  }}
                  className="w-full flex-row items-center justify-center gap-2 border border-primary/30 bg-primary/10 rounded-2xl py-3 active:scale-[0.98]"
                >
                  <Icon as={Mail} size={16} className="text-primary" />
                  <Text className="text-xs font-bold text-primary">
                    {t('settings.signInStoreAccount')}
                  </Text>
                </Pressable>

                {/* 3. Scan Pairing QR & Manual Code */}
                <View className="flex-row gap-2">
                  <Pressable
                    onPress={() => setShowScanner(true)}
                    className="flex-1 flex-row items-center justify-center gap-1.5 border border-border bg-muted/50 rounded-2xl py-3 active:scale-[0.98]"
                  >
                    <Icon as={QrCode} size={15} className="text-foreground" />
                    <Text className="text-xs font-bold text-foreground">
                      {t('welcome.scanQrCode')}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => setShowCodeInput(true)}
                    className="flex-1 flex-row items-center justify-center gap-1.5 border border-border bg-muted/50 rounded-2xl py-3 active:scale-[0.98]"
                  >
                    <Icon as={KeyRound} size={15} className="text-foreground" />
                    <Text className="text-xs font-bold text-foreground">
                      {t('trial.enterCode')}
                    </Text>
                  </Pressable>
                </View>

                {/* 4. Sales / Support WhatsApp */}
                <Pressable
                  onPress={() => {
                    const msg = encodeURIComponent(
                      `Hi, I want to activate ZynMobile for my retail store. Hardware Device UUID: ${trial.deviceId}`
                    );
                    Linking.openURL(`https://wa.me/918590001067?text=${msg}`).catch(() =>
                      Linking.openURL(`tel:+918590001067`)
                    );
                  }}
                  className="w-full flex-row items-center justify-center gap-1.5 border border-green-600/30 bg-green-600/5 rounded-2xl py-2.5 active:scale-[0.98] mt-1"
                >
                  <Icon as={MessageCircle} size={15} className="text-green-600" />
                  <Text className="text-xs font-semibold text-green-700 dark:text-green-400">
                    {t('settings.contactSales')}
                  </Text>
                </Pressable>
              </View>

              {/* Code Input inline form */}
              {showCodeInput && (
                <View className="gap-2.5 mt-3 pt-3 border-t border-border/60">
                  <Text className="text-xs font-bold text-foreground">
                    {t('settings.enterPairingOrActivationCode')}
                  </Text>
                  <View className="border border-border rounded-2xl overflow-hidden bg-background">
                    <TextInput
                      value={code}
                      onChangeText={(txt) => {
                        setCode(txt.toUpperCase());
                        setError('');
                      }}
                      placeholder="e.g. ZYN-PAIR-XXXX-1234"
                      placeholderTextColor="#888"
                      autoCapitalize="characters"
                      autoCorrect={false}
                      className="px-4 py-3 text-sm font-mono tracking-wider text-foreground"
                    />
                  </View>
                  {!!error && (
                    <Text className="text-xs text-destructive font-semibold px-1">{error}</Text>
                  )}
                  <View className="flex-row gap-2">
                    <Button
                      variant="outline"
                      onPress={() => {
                        setShowCodeInput(false);
                        setCode('');
                        setError('');
                      }}
                      className="flex-1 rounded-2xl h-11"
                    >
                      <Text className="text-xs font-bold text-foreground">{t('common.cancel')}</Text>
                    </Button>
                    <Button
                      onPress={() => handleActivate()}
                      loading={activateSubscription.isPending}
                      className="flex-1 rounded-2xl h-11 bg-primary"
                    >
                      <Text className="text-xs font-bold text-primary-foreground">
                        {t('common.save')}
                      </Text>
                    </Button>
                  </View>
                </View>
              )}
            </Card>
          </View>
        )}

        {/* ── Modals & Sheets ── */}

        {/* Pairing Scanner Modal with dedicated QR Reticle */}
        <BarcodeScannerModal
          visible={showScanner}
          mode="qr"
          title={t('trial.scanPairingQr')}
          onClose={() => setShowScanner(false)}
          onScanned={(scanned) => handleActivate(scanned)}
        />

        {/* Store Account Email & Password Login Modal */}
        {showAccountModal && (
          <View className="absolute inset-0 bg-black/60 justify-end" style={{ zIndex: 100 }}>
            <Pressable
              className="flex-1"
              onPress={() => !accountSubmitting && setShowAccountModal(false)}
            />
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
              className="bg-card rounded-t-3xl p-6 pb-10 border-t border-border shadow-2xl"
            >
              <View className="flex-row items-center justify-between mb-4">
                <View>
                  <Text className="text-base font-black text-foreground">
                    {t('settings.signInStoreAccount')}
                  </Text>
                  <Text className="text-[11px] text-muted-foreground font-mono">
                    {t('settings.terminalUuid')}: <Text className="font-bold text-primary">{trial.deviceId}</Text>
                  </Text>
                </View>
                <Pressable
                  onPress={() => !accountSubmitting && setShowAccountModal(false)}
                  className="w-8 h-8 rounded-full bg-muted items-center justify-center active:scale-90"
                >
                  <Icon as={X} size={16} className="text-foreground" />
                </Pressable>
              </View>

              {Boolean(error) && (
                <View className="p-3 rounded-xl bg-destructive/10 border border-destructive/30 mb-3">
                  <Text className="text-xs text-destructive text-center font-medium">{error}</Text>
                </View>
              )}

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

                {/* Optional Server Address for LAN/Custom setups */}
                <Pressable
                  onPress={() => setShowServerInput(!showServerInput)}
                  className="flex-row items-center gap-1.5 px-1 mt-0.5"
                >
                  <Icon as={Globe} size={12} className="text-muted-foreground" />
                  <Text className="text-[10px] text-muted-foreground underline">
                    {showServerInput ? t('trial.hideServerAddress') : t('trial.customServerAddress')}
                  </Text>
                </Pressable>

                {showServerInput && (
                  <View className="border border-border rounded-2xl overflow-hidden bg-background">
                    <TextInput
                      value={serverUrl}
                      onChangeText={setServerUrl}
                      placeholder="http://192.168.1.3:3000"
                      placeholderTextColor="#888"
                      autoCapitalize="none"
                      autoCorrect={false}
                      keyboardType="url"
                      className="px-4 py-2.5 text-xs font-mono text-foreground"
                    />
                  </View>
                )}

                <Button
                  onPress={handleAccountSignIn}
                  disabled={accountSubmitting}
                  className="h-12 rounded-2xl bg-primary mt-2 flex-row items-center justify-center gap-2"
                >
                  {accountSubmitting ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <Text className="text-sm font-bold text-primary-foreground">
                      {t('settings.signInLinkTerminal')}
                    </Text>
                  )}
                </Button>
              </View>
            </KeyboardAvoidingView>
          </View>
        )}

        {/* Owner PIN Verification Modal before Sign Out */}
        <OwnerPinModal
          visible={showOwnerPinModal}
          onSuccess={() => {
            setShowOwnerPinModal(false);
            setShowSignOutConfirmModal(true);
          }}
          onClose={() => setShowOwnerPinModal(false)}
          title={t('settings.verifyOwnerPin')}
          subtitle={t('settings.verifyOwnerPinSignOutSub')}
        />

        {/* Sign Out Confirmation Modal */}
        <AlertModal
          visible={showSignOutConfirmModal}
          title={t('settings.signOutConfirmTitle')}
          message={t('settings.signOutConfirmMessage')}
          type="danger"
          confirmText={t('settings.signOutDisconnect')}
          cancelText={t('common.cancel')}
          onConfirm={executeSignOut}
          onCancel={() => setShowSignOutConfirmModal(false)}
        />
      </ScrollView>

      {/* Multi-Workspace Selector Modal */}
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
