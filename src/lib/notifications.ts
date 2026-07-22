import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { getLowStockProducts } from '@/repositories/products.repo';
import { storage } from '@/lib/mmkv';

const LAST_NOTIFIED_KEY = 'low_stock_last_notified_at';
const MIN_RENOTIFY_HOURS = 12;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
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

export async function requestNotificationPermission(): Promise<boolean> {
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return true;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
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
  await Notifications.scheduleNotificationAsync({
    content: {
      title: '⚠️ Low Stock Alert',
      body:
        lowStock.length === 1
          ? `${lowStock[0].name} is running low (${lowStock[0].stockQuantity} ${lowStock[0].unit} left)`
          : `${lowStock.length} products are running low on stock`,
    },
    trigger: null, // fire immediately
  });

  storage.set(LAST_NOTIFIED_KEY, Date.now());
  return true;
}
