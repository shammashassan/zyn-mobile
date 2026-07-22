import { create } from 'zustand';

interface Toast {
  id: number;
  message: string;
  variant: 'success' | 'error' | 'info';
}

interface UiState {
  toast: Toast | null;
  showToast: (message: string, variant?: Toast['variant']) => void;
  clearToast: () => void;
}

export const useUiStore = create<UiState>((set) => ({
  toast: null,
  showToast: (message, variant = 'info') =>
    set({ toast: { id: Date.now(), message, variant } }),
  clearToast: () => set({ toast: null }),
}));
