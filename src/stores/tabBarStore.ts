import { create } from 'zustand';

interface TabBarState {
  isTabBarVisible: boolean;
  salesBadge: number;
  productsBadge: number;
  moreBadge: number;
  setTabBarVisible: (visible: boolean) => void;
  setSalesBadge: (count: number) => void;
  setProductsBadge: (count: number) => void;
  setMoreBadge: (count: number) => void;
}

export const useTabBarStore = create<TabBarState>((set) => ({
  isTabBarVisible: true,
  salesBadge: 0,
  productsBadge: 0,
  moreBadge: 0,
  setTabBarVisible: (visible) => set({ isTabBarVisible: visible }),
  setSalesBadge: (count) => set({ salesBadge: count }),
  setProductsBadge: (count) => set({ productsBadge: count }),
  setMoreBadge: (count) => set({ moreBadge: count }),
}));
