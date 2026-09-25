import { create } from 'zustand';
import { storage } from '@/lib/mmkv';

const STORAGE_KEY = 'cashier_mode_active';

interface RoleState {
  isCashierMode: boolean;
  isOwnerUnlocked: boolean;
  setCashierMode: (enabled: boolean) => void;
  unlockOwnerSession: () => void;
  lockOwnerSession: () => void;
}

export const useRoleStore = create<RoleState>((set) => ({
  isCashierMode: storage.getBoolean(STORAGE_KEY) ?? false,
  isOwnerUnlocked: false,

  setCashierMode: (enabled: boolean) => {
    storage.set(STORAGE_KEY, enabled);
    set({ isCashierMode: enabled, isOwnerUnlocked: false });
  },

  unlockOwnerSession: () => set({ isOwnerUnlocked: true }),
  lockOwnerSession: () => set({ isOwnerUnlocked: false }),
}));

export function isRestrictedMode(): boolean {
  const { isCashierMode, isOwnerUnlocked } = useRoleStore.getState();
  return isCashierMode && !isOwnerUnlocked;
}
