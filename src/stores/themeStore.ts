import { create } from 'zustand';
import { colorScheme as nativewindColorScheme } from 'nativewind';
import { storage } from '@/lib/mmkv';

export type ThemeMode = 'light' | 'dark' | 'system';

const THEME_KEY = 'theme_mode';

function applyToNativeWind(mode: ThemeMode) {
  nativewindColorScheme.set(mode);
}

const initialMode = (storage.getString(THEME_KEY) as ThemeMode | undefined) ?? 'system';
applyToNativeWind(initialMode);

interface ThemeState {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
}

export const useThemeStore = create<ThemeState>((set) => ({
  mode: initialMode,
  setMode: (mode) => {
    storage.set(THEME_KEY, mode);
    applyToNativeWind(mode);
    set({ mode });
  },
}));
