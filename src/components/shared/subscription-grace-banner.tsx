import * as React from 'react';
import { View, Pressable } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { AlertTriangle, ChevronRight, ExternalLink } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/components/ui/text';
import { Icon } from '@/components/ui/icon';
import { useTrialStatus } from '@/hooks/useTrial';
import { DEFAULT_SERVER_URL } from '@/services/subscription.service';
import { useTranslation } from '@/lib/i18n';
import { cn } from '@/lib/utils';

export function SubscriptionGraceBanner() {
  const { data: trial } = useTrialStatus();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  if (!trial?.isSubscription || !trial?.isInGracePeriod) {
    return null;
  }

  const daysRemaining = trial.graceDaysRemaining;
  const serverUrl = trial.serverUrl || DEFAULT_SERVER_URL;
  const billingUrl = `${serverUrl.replace(/\/+$/, '')}/portal/billing`;

  async function handleOpenBilling() {
    try {
      await WebBrowser.openBrowserAsync(billingUrl);
    } catch {
      // Fallback
    }
  }

  const message =
    daysRemaining === 1
      ? t('trial.graceBannerMessageSingle', { days: daysRemaining })
      : t('trial.graceBannerMessagePlural', { days: daysRemaining });

  return (
    <View
      style={{ paddingTop: Math.max(insets.top, 8) }}
      className="w-full bg-amber-500/15 border-b border-amber-500/30 px-4 pb-2.5 z-50"
    >
      <View className="flex-row items-center justify-between gap-3">
        <View className="flex-row items-center gap-2.5 flex-1">
          <View className="w-8 h-8 rounded-full bg-amber-500/20 items-center justify-center">
            <Icon as={AlertTriangle} size={16} className="text-amber-500" />
          </View>
          <View className="flex-1">
            <Text className="text-xs font-bold text-amber-500">
              {t('trial.graceBannerTitle')}
            </Text>
            <Text className="text-[11px] text-amber-600 dark:text-amber-400 font-medium leading-tight">
              {message}
            </Text>
          </View>
        </View>

        <Pressable
          onPress={handleOpenBilling}
          className="flex-row items-center gap-1 bg-amber-500 px-3 py-1.5 rounded-full active:opacity-80"
        >
          <Text className="text-xs font-bold text-white">
            {t('trial.graceBannerAction')}
          </Text>
          <Icon as={ExternalLink} size={12} className="text-white" />
        </Pressable>
      </View>
    </View>
  );
}
