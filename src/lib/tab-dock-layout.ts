import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Calculates the exact dynamic bottom padding required for screen containers
 * to clear the floating bottom navigation dock across all device screen sizes.
 */
export function useTabDockPadding() {
  const insets = useSafeAreaInsets();
  // Dock height (58px) + bottom margin + safe area inset + breathing room
  return 58 + Math.max(insets.bottom, 10) + 12;
}
