import { useRef, useCallback } from 'react';
import { NativeSyntheticEvent, NativeScrollEvent } from 'react-native';
import { useTabBarStore } from '@/stores/tabBarStore';

/**
 * Custom hook to handle hiding/showing the bottom tab dock on scroll.
 * Hides dock on scroll down, reveals on scroll up or near top.
 */
export function useScrollTabBar(threshold = 12) {
  const lastOffsetY = useRef(0);
  const setTabBarVisible = useTabBarStore((s) => s.setTabBarVisible);

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const currentY = event.nativeEvent.contentOffset.y;
      const diff = currentY - lastOffsetY.current;

      // Always show tab bar when near top of scrollable content
      if (currentY <= 15) {
        setTabBarVisible(true);
      } else if (diff > threshold) {
        // Scrolling down -> hide tab bar
        setTabBarVisible(false);
      } else if (diff < -threshold) {
        // Scrolling up -> reveal tab bar
        setTabBarVisible(true);
      }

      lastOffsetY.current = currentY;
    },
    [setTabBarVisible, threshold]
  );

  return { onScroll: handleScroll };
}
