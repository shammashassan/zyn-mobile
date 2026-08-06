import * as React from 'react';
import { useState, useEffect } from 'react';
import { View, Pressable, Linking, TextInput, Keyboard, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withDelay,
  withTiming,
  withSequence,
  withRepeat,
} from 'react-native-reanimated';
import { ShieldAlert, Phone, Mail, KeyRound, CheckCircle2, X, Smartphone } from 'lucide-react-native';
import { WhatsAppIcon } from '@/components/icons/WhatsAppIcon';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Card } from '@/components/ui/card';
import { useActivateLicense, useTrialStatus } from '@/hooks/useTrial';
import { useUiStore } from '@/stores/uiStore';
import { useTranslation } from '@/lib/i18n';
import { router } from 'expo-router';
import { useColorScheme } from 'nativewind';
import { cn } from '@/lib/utils';

// ─────────────────────────────────────────────────────────
// ⚠️  Update these with your actual contact details
// ─────────────────────────────────────────────────────────
const DEVELOPER_PHONE = '+91 85900 01067';
const DEVELOPER_WHATSAPP = '918590001067'; // no spaces / dashes
const DEVELOPER_EMAIL = 'hakttechnologies@gmail.com';
// ─────────────────────────────────────────────────────────

function openWhatsApp(deviceId: string) {
  const msg = encodeURIComponent(`Hi, I want to activate Zyn Mobile ERP for my Device ID: ${deviceId}`);
  Linking.openURL(`https://wa.me/${DEVELOPER_WHATSAPP}?text=${msg}`).catch(() =>
    Linking.openURL(`tel:${DEVELOPER_PHONE}`),
  );
}

function openCall() {
  Linking.openURL(`tel:${DEVELOPER_PHONE}`);
}

function openEmail(deviceId: string) {
  Linking.openURL(
    `mailto:${DEVELOPER_EMAIL}?subject=Zyn Mobile ERP Activation - Device ${deviceId}&body=Hi, I need an activation key for Device ID: ${deviceId}.`,
  );
}

// ─────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────

function AnimatedIcon() {
  const scale = useSharedValue(0);
  const glow = useSharedValue(0.6);

  useEffect(() => {
    // Gentle pop-in: high damping = no bounce
    scale.value = withDelay(200, withSpring(1, { damping: 22, stiffness: 180 }));
    // Slow subtle glow pulse
    glow.value = withRepeat(
      withSequence(withTiming(1, { duration: 2000 }), withTiming(0.5, { duration: 2000 })),
      -1,
      false,
    );
  }, []);

  const iconStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const glowStyle = useAnimatedStyle(() => ({ opacity: glow.value }));

  return (
    <View className="items-center justify-center mb-6">
      <Animated.View style={glowStyle} className="absolute w-28 h-28 rounded-full bg-destructive/20" />
      <Animated.View style={iconStyle} className="w-20 h-20 rounded-full bg-destructive/15 border-2 border-destructive/40 items-center justify-center">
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
}

function ContactButton({ icon, label, subLabel, onPress, accentClass, customIcon }: ContactButtonProps & { customIcon?: React.ReactNode }) {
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

function ActivationModal({
  visible,
  onClose,
  deviceId,
}: {
  visible: boolean;
  onClose: () => void;
  deviceId: string;
}) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [keyboardOffset, setKeyboardOffset] = useState(0);
  const activateLicense = useActivateLicense();
  const { refetch } = useTrialStatus();
  const { t } = useTranslation();

  const slideY = useSharedValue(600);

  // Track keyboard height and push the sheet up above it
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
    const success = await activateLicense.mutateAsync(code);
    if (success) {
      await refetch();
      onClose();
      router.replace('/(tabs)');
    } else {
      setError(t('trial.invalidCode'));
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
        <View className="flex-row items-center justify-between mb-4">
          <View>
            <Text className="text-base font-black text-foreground">{t('trial.enterActivationCode')}</Text>
            <Text className="text-xs text-muted-foreground">{t('trial.deviceId')}: <Text className="font-mono font-bold text-primary">{deviceId}</Text></Text>
          </View>
          <Pressable onPress={onClose} className="w-8 h-8 rounded-full bg-muted items-center justify-center active:scale-90">
            <Icon as={X} size={16} className="text-foreground" />
          </Pressable>
        </View>

        <View className="gap-3">
          <View className="border border-border rounded-2xl overflow-hidden bg-background">
            <TextInput
              value={code}
              onChangeText={(t) => { setCode(t.toUpperCase()); setError(''); }}
              placeholder={`ZYN-${deviceId || 'DEVICE'}-XXXXXX`}
              placeholderTextColor="#888"
              autoCapitalize="characters"
              autoCorrect={false}
              className="px-4 py-3.5 text-sm font-mono tracking-widest text-foreground"
            />
          </View>

          {!!error && (
            <Text className="text-xs text-destructive font-semibold px-1">{error}</Text>
          )}

          <Button
            onPress={handleActivate}
            loading={activateLicense.isPending}
            className="rounded-2xl h-12 bg-primary"
          >
            <View className="flex-row items-center gap-2">
              <Icon as={CheckCircle2} size={18} className="text-primary-foreground" />
              <Text className="font-bold text-primary-foreground text-sm">{t('trial.enterCode')}</Text>
            </View>
          </Button>
        </View>
      </Animated.View>
    </View>
  );
}

// ─────────────────────────────────────────────────────────
// Main Screen
// ─────────────────────────────────────────────────────────

export default function TrialExpiredScreen() {
  const [showModal, setShowModal] = useState(false);
  const { data: trial } = useTrialStatus();
  const showToast = useUiStore((s) => s.showToast);
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';

  const fadeIn = useSharedValue(0);
  const slideY = useSharedValue(40);

  const deviceId = trial?.deviceId ?? 'LOADING';

  useEffect(() => {
    fadeIn.value = withDelay(80, withTiming(1, { duration: 400 }));
    // Soft slide up — no spring bounce, just a gentle ease
    slideY.value = withDelay(100, withTiming(0, { duration: 420 }));
  }, []);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: fadeIn.value,
    transform: [{ translateY: slideY.value }],
  }));

  return (
    <View className="flex-1 bg-background">
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingTop: 48, paddingBottom: 40, justifyContent: 'center', alignItems: 'center' }}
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
              <Text className="text-2xl font-black text-primary font-mono tracking-widest my-1">
                {deviceId}
              </Text>
              <Text className="text-[10px] text-muted-foreground text-center">
                {t('trial.deviceIdHint')}
              </Text>
            </Card>

            {/* Contact Card */}
            <Card className="w-full p-4 rounded-card border border-border bg-card shadow-sm mb-4">
              <Text className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">
                {t('trial.contactDeveloper')}
              </Text>
              <View className="gap-2.5">
                <ContactButton
                  icon={Phone}
                  label={t('trial.sendWhatsApp')}
                  subLabel={DEVELOPER_PHONE}
                  onPress={() => openWhatsApp(deviceId)}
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
                  onPress={() => openEmail(deviceId)}
                  accentClass="bg-orange-500"
                />
              </View>
            </Card>

            {/* Divider */}
            <View className="flex-row items-center gap-3 w-full mb-4">
              <View className="flex-1 h-px bg-border" />
              <Text className="text-xs text-muted-foreground">{t('trial.or')}</Text>
              <View className="flex-1 h-px bg-border" />
            </View>

            {/* Activation Button */}
            <Pressable
              onPress={() => setShowModal(true)}
              className="w-full flex-row items-center justify-center gap-2 border border-primary/40 bg-primary/5 rounded-2xl py-3.5 active:scale-[0.98]"
            >
              <Icon as={KeyRound} size={18} className="text-primary" />
              <Text className="text-sm font-bold text-primary">{t('trial.enterActivationCode')}</Text>
            </Pressable>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>

      <ActivationModal visible={showModal} onClose={() => setShowModal(false)} deviceId={deviceId} />
    </View>
  );
}
