import * as React from 'react';
import { useState, useEffect } from 'react';
import {
  View,
  Pressable,
  Linking,
  TextInput,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withDelay,
  withTiming,
  withSequence,
  withRepeat,
} from 'react-native-reanimated';
import {
  ShieldAlert,
  Phone,
  Mail,
  KeyRound,
  CheckCircle2,
  X,
  Smartphone,
  QrCode,
  Globe,
  Copy,
} from 'lucide-react-native';
import * as Clipboard from 'expo-clipboard';
import { WhatsAppIcon } from '@/components/icons/WhatsAppIcon';
import { GoogleIcon } from '@/components/icons/GoogleIcon';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Card } from '@/components/ui/card';
import {
  useActivateSubscription,
  useActivateWithAccount,
  useActivateWithGoogle,
  useCompleteWorkspaceActivation,
  useTrialStatus,
} from '@/hooks/useTrial';
import {
  type WorkspaceOption,
  type PendingAuthData,
} from '@/services/subscription.service';
import { WorkspaceSelectorModal } from '@/components/shared/workspace-selector-modal';
import { useUiStore } from '@/stores/uiStore';
import { useTranslation } from '@/lib/i18n';
import { router } from 'expo-router';
import { BarcodeScannerModal } from '@/components/shared/barcode-scanner-modal';
import { cn } from '@/lib/utils';

// ─────────────────────────────────────────────────────────
// Support Contact Details
// ─────────────────────────────────────────────────────────
const DEVELOPER_PHONE = '+91 85900 01067';
const DEVELOPER_WHATSAPP = '918590001067';
const DEVELOPER_EMAIL = 'hakttechnologies@gmail.com';
// ─────────────────────────────────────────────────────────

function openWhatsApp(deviceId: string, t: (k: any, p?: any) => string) {
  const msg = encodeURIComponent(
    t('trial.whatsappHelpMsg', { deviceId })
  );
  Linking.openURL(`https://wa.me/${DEVELOPER_WHATSAPP}?text=${msg}`).catch(() =>
    Linking.openURL(`tel:${DEVELOPER_PHONE}`)
  );
}

function openCall() {
  Linking.openURL(`tel:${DEVELOPER_PHONE}`);
}

function openEmail(deviceId: string, t: (k: any, p?: any) => string) {
  const subject = encodeURIComponent(t('trial.emailSubject', { deviceId }));
  const body = encodeURIComponent(t('trial.emailBody', { deviceId }));
  Linking.openURL(`mailto:${DEVELOPER_EMAIL}?subject=${subject}&body=${body}`);
}

// ─────────────────────────────────────────────────────────
// Animated Glow Icon
// ─────────────────────────────────────────────────────────

function AnimatedIcon() {
  const scale = useSharedValue(0);
  const glow = useSharedValue(0.6);

  useEffect(() => {
    scale.value = withDelay(200, withSpring(1, { damping: 22, stiffness: 180 }));
    glow.value = withRepeat(
      withSequence(withTiming(1, { duration: 2000 }), withTiming(0.5, { duration: 2000 })),
      -1,
      false
    );
  }, []);

  const iconStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const glowStyle = useAnimatedStyle(() => ({ opacity: glow.value }));

  return (
    <View className="items-center justify-center mb-6">
      <Animated.View style={glowStyle} className="absolute w-28 h-28 rounded-full bg-destructive/20" />
      <Animated.View
        style={iconStyle}
        className="w-20 h-20 rounded-full border-2 border-destructive/40 bg-destructive/15 items-center justify-center"
      >
        <Icon as={ShieldAlert} size={38} className="text-destructive" />
      </Animated.View>
    </View>
  );
}

interface ContactButtonProps {
  icon: typeof Phone;
  label: string;
  subLabel: string;
  onPress: () => void;
  accentClass: string;
  customIcon?: React.ReactNode;
}

function ContactButton({
  icon,
  label,
  subLabel,
  onPress,
  accentClass,
  customIcon,
}: ContactButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center gap-3 p-3.5 rounded-2xl border border-border bg-card active:scale-[0.97]"
    >
      <View className={cn('w-10 h-10 rounded-xl items-center justify-center', accentClass)}>
        {customIcon ?? <Icon as={icon} size={20} className="text-white" />}
      </View>
      <View className="flex-1">
        <Text className="text-sm font-bold text-foreground">{label}</Text>
        <Text className="text-xs text-muted-foreground">{subLabel}</Text>
      </View>
    </Pressable>
  );
}

// ─────────────────────────────────────────────────────────
// Activation Modal Sheet
// ─────────────────────────────────────────────────────────

function ActivationModal({
  visible,
  onClose,
  deviceId,
  onOpenScanner,
  onWorkspaceSelectionRequired,
}: {
  visible: boolean;
  onClose: () => void;
  deviceId: string;
  onOpenScanner: () => void;
  onWorkspaceSelectionRequired: (workspaces: WorkspaceOption[], pendingAuth: PendingAuthData) => void;
}) {
  const [code, setCode] = useState('');
  const [tab, setTab] = useState<'code' | 'account'>('code');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [serverUrl, setServerUrl] = useState('');
  const [showServerInput, setShowServerInput] = useState(false);
  const [error, setError] = useState('');
  const [keyboardOffset, setKeyboardOffset] = useState(0);
  const activateSubscription = useActivateSubscription();
  const activateWithAccount = useActivateWithAccount();
  const { refetch } = useTrialStatus();
  const showToast = useUiStore((s) => s.showToast);
  const { t } = useTranslation();

  const slideY = useSharedValue(600);

  useEffect(() => {
    const showSub = Keyboard.addListener('keyboardDidShow', (e) => {
      setKeyboardOffset(e.endCoordinates.height);
    });
    const hideSub = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardOffset(0);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  useEffect(() => {
    if (visible) {
      slideY.value = withTiming(0, { duration: 320 });
    } else {
      slideY.value = withTiming(600, { duration: 240 });
    }
  }, [visible]);

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: slideY.value }],
  }));

  async function handleActivate() {
    setError('');
    if (!code.trim()) {
      setError(t('trial.pleaseEnterCode'));
      return;
    }
    const result = await activateSubscription.mutateAsync({
      code: code.trim(),
      serverUrl: serverUrl.trim() || undefined,
    });

    if (result.success) {
      await refetch();
      showToast(
        result.subscription?.customerName
          ? t('trial.welcomeUser', { name: result.subscription.customerName })
          : t('trial.activatedSuccess'),
        'success'
      );
      onClose();
      router.replace('/(tabs)');
    } else {
      setError(result.error || t('trial.invalidCode'));
    }
  }

  async function handleAccountActivate() {
    setError('');
    if (!email.trim() || !password.trim()) {
      setError(t('trial.enterEmailPassword'));
      return;
    }
    const result = await activateWithAccount.mutateAsync({
      email: email.trim(),
      password,
      serverUrl: serverUrl.trim() || undefined,
    });

    if (result.requiresWorkspaceSelection && result.workspaces && result.pendingAuth) {
      onClose();
      onWorkspaceSelectionRequired(result.workspaces, result.pendingAuth);
      return;
    }

    if (result.success) {
      await refetch();
      showToast(
        result.subscription?.customerName
          ? t('trial.welcomeUser', { name: result.subscription.customerName })
          : t('trial.activatedSuccess'),
        'success'
      );
      onClose();
      router.replace('/(tabs)');
    } else {
      setError(result.error || t('trial.accountActivationFailed'));
    }
  }

  if (!visible) return null;

  return (
    <View className="absolute inset-0 bg-black/50 justify-end" style={{ zIndex: 100 }}>
      <Pressable className="flex-1" onPress={onClose} />
      <Animated.View
        style={[sheetStyle, { marginBottom: keyboardOffset > 0 ? keyboardOffset + 12 : 0 }]}
        className="bg-card rounded-t-3xl p-6 pb-10 border-t border-border"
      >
        <View className="flex-row items-center justify-between mb-3">
          <View>
            <Text className="text-base font-black text-foreground">
              {t('trial.enterActivationCode')}
            </Text>
            <Text className="text-xs text-muted-foreground">
              {t('trial.deviceId')}:{' '}
              <Text className="font-mono font-bold text-primary">{deviceId}</Text>
            </Text>
          </View>
          <Pressable
            onPress={onClose}
            className="w-8 h-8 rounded-full bg-muted items-center justify-center active:scale-90"
          >
            <Icon as={X} size={16} className="text-foreground" />
          </Pressable>
        </View>

        {/* Mode Selector Tabs */}
        <View className="flex-row gap-2 mb-4">
          <Pressable
            onPress={() => {
              setTab('code');
              setError('');
            }}
            className={cn(
              'flex-1 py-2.5 rounded-xl items-center justify-center border',
              tab === 'code' ? 'border-primary bg-primary/10' : 'border-border bg-background'
            )}
          >
            <Text className={cn('text-xs font-bold', tab === 'code' ? 'text-primary' : 'text-muted-foreground')}>
              {t('trial.tabActivationCode')}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              setTab('account');
              setError('');
            }}
            className={cn(
              'flex-1 py-2.5 rounded-xl items-center justify-center border',
              tab === 'account' ? 'border-primary bg-primary/10' : 'border-border bg-background'
            )}
          >
            <Text className={cn('text-xs font-bold', tab === 'account' ? 'text-primary' : 'text-muted-foreground')}>
              {t('trial.tabStoreAccount')}
            </Text>
          </Pressable>
        </View>

        {tab === 'code' ? (
          <View className="gap-3">
            <View className="border border-border rounded-2xl overflow-hidden bg-background">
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
                className="px-4 py-3.5 text-sm font-mono tracking-widest text-foreground"
              />
            </View>

            {/* Optional Server URL */}
            <Pressable
              onPress={() => setShowServerInput(!showServerInput)}
              className="flex-row items-center gap-1.5 px-1"
            >
              <Icon as={Globe} size={12} className="text-muted-foreground" />
              <Text className="text-[11px] text-muted-foreground underline">
                {showServerInput ? t('trial.hideServerAddress') : t('trial.customServerAddress')}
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

            {!!error && (
              <Text className="text-xs text-destructive font-semibold px-1">{error}</Text>
            )}

            <View className="flex-row gap-2 mt-1">
              <Button
                variant="outline"
                onPress={() => {
                  onClose();
                  onOpenScanner();
                }}
                className="flex-1 rounded-2xl h-12 border-primary/40 bg-primary/5"
              >
                <View className="flex-row items-center gap-2">
                  <Icon as={QrCode} size={18} className="text-primary" />
                  <Text className="font-bold text-primary text-sm">{t('trial.scanQr')}</Text>
                </View>
              </Button>

              <Button
                onPress={handleActivate}
                loading={activateSubscription.isPending}
                className="flex-1 rounded-2xl h-12 bg-primary"
              >
                <View className="flex-row items-center gap-2">
                  <Icon as={CheckCircle2} size={18} className="text-primary-foreground" />
                  <Text className="font-bold text-primary-foreground text-sm">{t('trial.activate')}</Text>
                </View>
              </Button>
            </View>
          </View>
        ) : (
          <View className="gap-3">
            <View className="border border-border rounded-2xl overflow-hidden bg-background">
              <TextInput
                value={email}
                onChangeText={(txt) => {
                  setEmail(txt);
                  setError('');
                }}
                placeholder="store@example.com"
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
                className="px-4 py-3 text-sm text-foreground"
              />
            </View>

            {/* Optional Server URL */}
            <Pressable
              onPress={() => setShowServerInput(!showServerInput)}
              className="flex-row items-center gap-1.5 px-1"
            >
              <Icon as={Globe} size={12} className="text-muted-foreground" />
              <Text className="text-[11px] text-muted-foreground underline">
                {showServerInput ? t('trial.hideServerAddress') : t('trial.customServerAddress')}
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

            {!!error && (
              <Text className="text-xs text-destructive font-semibold px-1">{error}</Text>
            )}

            <Button
              onPress={handleAccountActivate}
              loading={activateWithAccount.isPending}
              className="w-full rounded-2xl h-12 bg-primary mt-1"
            >
              <View className="flex-row items-center justify-center gap-2">
                <Icon as={CheckCircle2} size={18} className="text-primary-foreground" />
                <Text className="font-bold text-primary-foreground text-sm">
                  {t('trial.signInAndActivate')}
                </Text>
              </View>
            </Button>
          </View>
        )}
      </Animated.View>
    </View>
  );
}

// ─────────────────────────────────────────────────────────
// Main Screen
// ─────────────────────────────────────────────────────────

export default function TrialExpiredScreen() {
  const [showModal, setShowModal] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const { data: trial, refetch } = useTrialStatus();
  const activateSubscription = useActivateSubscription();
  const activateWithGoogle = useActivateWithGoogle();
  const completeWorkspaceActivation = useCompleteWorkspaceActivation();
  const showToast = useUiStore((s) => s.showToast);
  const { t } = useTranslation();

  // Multi-workspace selection state
  const [workspaces, setWorkspaces] = useState<WorkspaceOption[]>([]);
  const [pendingAuth, setPendingAuth] = useState<PendingAuthData | null>(null);
  const [showWorkspaceModal, setShowWorkspaceModal] = useState(false);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | undefined>();

  const fadeIn = useSharedValue(0);
  const slideY = useSharedValue(40);

  const deviceId = trial?.deviceId ?? 'LOADING';

  useEffect(() => {
    fadeIn.value = withDelay(80, withTiming(1, { duration: 400 }));
    slideY.value = withDelay(100, withTiming(0, { duration: 420 }));
  }, []);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: fadeIn.value,
    transform: [{ translateY: slideY.value }],
  }));

  async function handleGoogleActivate() {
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
            ? t('trial.welcomeUser', { name: result.subscription.customerName })
            : t('trial.activatedSuccess'),
          'success'
        );
        router.replace('/(tabs)');
      } else {
        showToast(result.error || t('trial.googleActivationFailed'), 'error');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t('trial.googleActivationFailed');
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
            ? t('trial.welcomeUser', { name: result.subscription.customerName })
            : t('trial.activatedSuccess'),
          'success'
        );
        router.replace('/(tabs)');
      } else {
        showToast(result.error || 'Failed to connect workspace.', 'error');
      }
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Workspace connection failed.', 'error');
    } finally {
      setWorkspaceLoading(false);
    }
  }

  async function handleQrScanned(scannedValue: string) {
    setShowScanner(false);
    try {
      const result = await activateSubscription.mutateAsync(scannedValue);
      if (result.success) {
        await refetch();
        showToast(
          result.subscription?.customerName
            ? t('trial.welcomeUser', { name: result.subscription.customerName })
            : t('trial.activatedSuccess'),
          'success'
        );
        router.replace('/(tabs)');
      } else {
        showToast(result.error || t('trial.invalidCode'), 'error');
        setShowModal(true);
      }
    } catch {
      showToast(t('trial.invalidCode'), 'error');
      setShowModal(true);
    }
  }

  async function handleCopyDeviceId() {
    try {
      await Clipboard.setStringAsync(deviceId);
      showToast(t('trial.copiedToClipboard'), 'success');
    } catch {
      showToast(t('trial.copiedToClipboard'), 'success');
    }
  }

  return (
    <View className="flex-1 bg-background">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: 24,
            paddingTop: 48,
            paddingBottom: 40,
            justifyContent: 'center',
            alignItems: 'center',
          }}
          keyboardShouldPersistTaps="handled"
        >
          <Animated.View style={[containerStyle, { width: '100%', alignItems: 'center' }]}>
            <AnimatedIcon />

            {/* Header */}
            <Text className="text-3xl font-black text-foreground text-center mb-2">
              {t('trial.trialPeriodEnded')}
            </Text>
            <Text className="text-sm text-muted-foreground text-center mb-6 leading-relaxed max-w-xs">
              {t('trial.trialExpiredSub')}
            </Text>

            {/* Device ID Card */}
            <Card className="w-full p-4 rounded-card border border-primary/30 bg-primary/5 shadow-sm mb-4 items-center">
              <View className="flex-row items-center gap-2 mb-1">
                <Icon as={Smartphone} size={16} className="text-primary" />
                <Text className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                  {t('trial.yourDeviceId')}
                </Text>
              </View>
              <Text className="text-2xl font-black text-primary font-mono tracking-widest my-1 text-center">
                {deviceId}
              </Text>
              <Pressable
                onPress={handleCopyDeviceId}
                className="flex-row items-center gap-1.5 mt-1 px-3 py-1 rounded-full bg-primary/10 active:opacity-70"
              >
                <Icon as={Copy} size={12} className="text-primary" />
                <Text className="text-xs font-semibold text-primary">
                  {t('trial.copyHardwareId')}
                </Text>
              </Pressable>
            </Card>

            {/* Primary Action Buttons */}
            <View className="w-full gap-2.5 mb-5">
              {/* Top: One-Tap Google */}
              <Pressable
                onPress={handleGoogleActivate}
                disabled={googleLoading}
                className="w-full flex-row items-center justify-center gap-3 border-2 border-primary/40 bg-card rounded-2xl py-3.5 shadow-sm active:scale-[0.98]"
              >
                {googleLoading ? (
                  <ActivityIndicator size="small" />
                ) : (
                  <GoogleIcon size={20} />
                )}
                <Text className="text-sm font-black text-foreground">
                  {t('welcome.continueWithGoogle')}
                </Text>
              </Pressable>

              {/* Two Options Below: Scan QR & Manual Code */}
              <View className="flex-row gap-2.5">
                <Button
                  onPress={() => setShowScanner(true)}
                  className="flex-1 h-12 rounded-2xl bg-primary flex-row items-center justify-center gap-2 shadow-sm"
                >
                  <Icon as={QrCode} size={18} className="text-primary-foreground" />
                  <Text className="text-xs font-bold text-primary-foreground">{t('welcome.scanQrCode')}</Text>
                </Button>

                <Pressable
                  onPress={() => setShowModal(true)}
                  className="flex-1 flex-row items-center justify-center gap-2 border border-border bg-card rounded-2xl py-3 active:scale-[0.98]"
                >
                  <Icon as={KeyRound} size={16} className="text-foreground" />
                  <Text className="text-xs font-bold text-foreground">
                    {t('welcome.enterManualCode')}
                  </Text>
                </Pressable>
              </View>
            </View>

            {/* Contact Card */}
            <Card className="w-full p-4 rounded-card border border-border bg-card shadow-sm">
              <Text className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">
                {t('trial.contactDeveloper')}
              </Text>
              <View className="gap-2.5">
                <ContactButton
                  icon={Phone}
                  label={t('trial.sendWhatsApp')}
                  subLabel={DEVELOPER_PHONE}
                  onPress={() => openWhatsApp(deviceId, t)}
                  accentClass="bg-green-600"
                  customIcon={<WhatsAppIcon size={20} color="#ffffff" />}
                />
                <ContactButton
                  icon={Phone}
                  label={t('trial.callDeveloper')}
                  subLabel={DEVELOPER_PHONE}
                  onPress={openCall}
                  accentClass="bg-blue-600"
                />
                <ContactButton
                  icon={Mail}
                  label={t('trial.emailDeviceId')}
                  subLabel={DEVELOPER_EMAIL}
                  onPress={() => openEmail(deviceId, t)}
                  accentClass="bg-orange-500"
                />
              </View>
            </Card>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>

      <ActivationModal
        visible={showModal}
        onClose={() => setShowModal(false)}
        deviceId={deviceId}
        onOpenScanner={() => setShowScanner(true)}
        onWorkspaceSelectionRequired={(wsList, authData) => {
          setWorkspaces(wsList);
          setPendingAuth(authData);
          setShowWorkspaceModal(true);
        }}
      />

      <BarcodeScannerModal
        visible={showScanner}
        onClose={() => setShowScanner(false)}
        onScanned={handleQrScanned}
      />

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
    </View>
  );
}
