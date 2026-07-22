import * as TaskManager from 'expo-task-manager';
import * as BackgroundTask from 'expo-background-task';
import { checkLowStockAndNotify } from './notifications';

export const LOW_STOCK_TASK = 'zynmobile-low-stock-check';

// Task definitions must run at module scope (not inside a component or
// effect) so the native side can find them after a cold start / device
// reboot, per Expo's background-task docs.
TaskManager.defineTask(LOW_STOCK_TASK, async () => {
  try {
    const notified = await checkLowStockAndNotify();
    return notified
      ? BackgroundTask.BackgroundTaskResult.Success
      : BackgroundTask.BackgroundTaskResult.Success;
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

/**
 * Registers the OS-scheduled background check. Per the hybrid model this
 * project uses: this only actually fires in a Development Build or
 * standalone build — Expo Go has no background task support, and iOS/
 * Android both apply their own opportunistic scheduling on top of the
 * minimum interval requested here, so "every 6 hours" is a floor, not a
 * guarantee. The always-reliable path is the app-triggered check in
 * notifications.ts, run every time the dashboard loads.
 */
export async function registerLowStockBackgroundTask(): Promise<void> {
  try {
    const isRegistered = await TaskManager.isTaskRegisteredAsync(LOW_STOCK_TASK);
    if (isRegistered) return;
    await BackgroundTask.registerTaskAsync(LOW_STOCK_TASK, {
      minimumInterval: 6 * 60, // minutes
    });
  } catch {
    // Background tasks are unavailable in Expo Go and on some platforms —
    // this is expected and non-fatal; the app-triggered check still covers it.
  }
}
