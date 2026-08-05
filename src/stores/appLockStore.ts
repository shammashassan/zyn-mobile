import { create } from 'zustand';
import { storage } from '@/lib/mmkv';

const KEYS = {
  enabled: 'lock_enabled',
  biometric: 'lock_biometric_enabled',
  graceMinutes: 'lock_grace_minutes',
  lastBackgroundedAt: 'lock_last_backgrounded_at',
};

interface AppLockState {
  enabled: boolean;
  biometricEnabled: boolean;
  graceMinutes: number; // 0 = immediately
  isLocked: boolean;
  suppressLock: boolean;
  setSuppressLock: (suppress: boolean) => void;
  setEnabled: (enabled: boolean) => void;
  setBiometricEnabled: (enabled: boolean) => void;
  setGraceMinutes: (minutes: number) => void;
  lock: () => void;
  unlock: () => void;
  onAppBackgrounded: () => void;
  /** Called on app foreground/cold-start; returns whether the lock screen should show. */
  checkShouldLock: () => boolean;
}

export const useAppLockStore = create<AppLockState>((set, get) => ({
  enabled: storage.getBoolean(KEYS.enabled) ?? false,
  biometricEnabled: storage.getBoolean(KEYS.biometric) ?? false,
  graceMinutes: storage.getNumber(KEYS.graceMinutes) ?? 0,
  isLocked: storage.getBoolean(KEYS.enabled) ?? false,
  suppressLock: false,

  setSuppressLock: (suppress) => set({ suppressLock: suppress }),

  setEnabled: (enabled) => {
    storage.set(KEYS.enabled, enabled);
    set({ enabled });
  },
  setBiometricEnabled: (enabled) => {
    storage.set(KEYS.biometric, enabled);
    set({ biometricEnabled: enabled });
  },
  setGraceMinutes: (minutes) => {
    storage.set(KEYS.graceMinutes, minutes);
    set({ graceMinutes: minutes });
  },

  lock: () => set({ isLocked: true }),
  unlock: () => set({ isLocked: false }),

  onAppBackgrounded: () => {
    if (get().suppressLock) return;
    storage.set(KEYS.lastBackgroundedAt, Date.now());
  },

  checkShouldLock: () => {
    const { enabled, graceMinutes, suppressLock } = get();
    if (!enabled || suppressLock) return false;
    if (graceMinutes === 0) return true;

    const lastBackgrounded = storage.getNumber(KEYS.lastBackgroundedAt);
    if (!lastBackgrounded) return false;
    const elapsedMinutes = (Date.now() - lastBackgrounded) / (60 * 1000);
    return elapsedMinutes >= graceMinutes;
  },
}));

/** Helper to run a system activity (like ImagePicker / DocumentPicker) without triggering App Lock. */
export async function withLockSuppression<T>(action: () => Promise<T>): Promise<T> {
  const store = useAppLockStore.getState();
  store.setSuppressLock(true);
  try {
    return await action();
  } finally {
    setTimeout(() => {
      useAppLockStore.getState().setSuppressLock(false);
    }, 500);
  }
}
