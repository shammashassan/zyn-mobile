import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { getLowStockProducts } from '@/repositories/products.repo';
import { storage } from '@/lib/mmkv';
import type { TrialStatus } from '@/services/trial.service';
import { DICTIONARIES } from '@/locales';
import { getLanguage } from '@/lib/i18n';

const LAST_NOTIFIED_KEY = 'low_stock_last_notified_at';
const MIN_RENOTIFY_HOURS = 12;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function ensureNotificationChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  // Channel must exist before any notification is scheduled on Android 8+,
  // and creating it here (once, before first use) avoids a silent no-op if
  // it were created after the first scheduling call.
  await Notifications.setNotificationChannelAsync('low-stock', {
    name: 'Low Stock Alerts',
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

export async function ensureTrialNotificationChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('trial-alerts', {
    name: 'Trial Period Alerts',
    importance: Notifications.AndroidImportance.HIGH,
  });
}

export async function requestNotificationPermission(): Promise<boolean> {
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return true;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

const TRIAL_NOTIFICATION_IDS = {
  threeDaysLeft: 'trial-warning-3days',
  oneDayLeft: 'trial-warning-1day',
  expiredToday: 'trial-expired-today',
} as const;

export async function cancelTrialNotifications(): Promise<void> {
  try {
    for (const id of Object.values(TRIAL_NOTIFICATION_IDS)) {
      await Notifications.cancelScheduledNotificationAsync(id);
    }
  } catch (err) {}
}

export async function syncTrialNotifications(trialStatus: TrialStatus): Promise<void> {
  try {
    if (trialStatus.isActivated) {
      await cancelTrialNotifications();
      return;
    }

    if (!trialStatus.trialStartedAt || trialStatus.isExpired) {
      return;
    }

    const { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') {
      const { status: newStatus } = await Notifications.requestPermissionsAsync();
      if (newStatus !== 'granted') return;
    }

    await ensureTrialNotificationChannel();

    const lang = getLanguage();
    const dict = (DICTIONARIES[lang] || DICTIONARIES.en).trial;
    const startedMs = new Date(trialStatus.trialStartedAt).getTime();
    const now = Date.now();

    const milestones = [
      {
        id: TRIAL_NOTIFICATION_IDS.threeDaysLeft,
        triggerMs: startedMs + 7 * 24 * 60 * 60 * 1000,
        title: dict.notify3DaysTitle,
        body: dict.notify3DaysBody,
      },
      {
        id: TRIAL_NOTIFICATION_IDS.oneDayLeft,
        triggerMs: startedMs + 9 * 24 * 60 * 60 * 1000,
        title: dict.notify1DayTitle,
        body: dict.notify1DayBody,
      },
      {
        id: TRIAL_NOTIFICATION_IDS.expiredToday,
        triggerMs: startedMs + 10 * 24 * 60 * 60 * 1000,
        title: dict.notifyExpiredTitle,
        body: dict.notifyExpiredBody,
      },
    ];

    for (const item of milestones) {
      if (item.triggerMs > now) {
        const triggerDate = new Date(item.triggerMs);
        await Notifications.scheduleNotificationAsync({
          identifier: item.id,
          content: {
            title: item.title,
            body: item.body,
            sound: true,
            ...(Platform.OS === 'android' ? { channelId: 'trial-alerts' } : {}),
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: triggerDate,
          },
        });
      }
    }
  } catch (err) {
    console.warn('Failed to sync trial notifications:', err);
  }
}

/**
 * App-triggered low-stock check — the reliable half of the hybrid model.
 * Called from the dashboard on every load. Rate-limited to once per
 * MIN_RENOTIFY_HOURS so it doesn't nag on every app open.
 * Returns true if a notification was sent.
 */
export async function checkLowStockAndNotify(): Promise<boolean> {
  const { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') return false;

  const lastNotified = storage.getNumber(LAST_NOTIFIED_KEY);
  if (lastNotified && Date.now() - lastNotified < MIN_RENOTIFY_HOURS * 60 * 60 * 1000) {
    return false;
  }

  const lowStock = await getLowStockProducts();
  if (lowStock.length === 0) return false;

  await ensureNotificationChannel();

  const lang = getLanguage();
  const dict = (DICTIONARIES[lang] || DICTIONARIES.en).notifications;

  const title = dict?.lowStockTitle || '⚠️ Low Stock Alert';
  const body =
    lowStock.length === 1
      ? (dict?.lowStockSingle || '{{name}} is running low ({{count}} {{unit}} left)')
          .replace('{{name}}', lowStock[0].name)
          .replace('{{count}}', String(lowStock[0].stockQuantity))
          .replace('{{unit}}', lowStock[0].unit)
      : (dict?.lowStockMultiple || '{{count}} products are running low on stock')
          .replace('{{count}}', String(lowStock.length));

  await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      ...(Platform.OS === 'android' ? { channelId: 'low-stock' } : {}),
    },
    trigger: null, // fire immediately
  });

  storage.set(LAST_NOTIFIED_KEY, Date.now());
  return true;
}
