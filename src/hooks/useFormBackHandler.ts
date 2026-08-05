import { useEffect } from 'react';
import { BackHandler } from 'react-native';
import { router } from 'expo-router';

/**
 * Handles Android hardware back button on create / edit / detail pages.
 *
 * Behaviour:
 * - If the JS navigation stack has a previous entry (e.g. the user navigated
 *   here from the section list), router.back() is used — so the OS back and
 *   the header back do the same thing.
 * - If there is NO previous entry (e.g. the page was deep-linked or opened
 *   from a different tab like the dashboard), the hardware back falls back to
 *   `fallbackRoute` instead of closing the app or doing nothing.
 *
 * @param fallbackRoute  The section root to navigate to when there is nothing
 *                       to go back to (e.g. '/more/expenses', '/(tabs)/products').
 */
export function useFormBackHandler(fallbackRoute: string) {
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace(fallbackRoute as any);
      }
      // Return true to prevent default (which would close the app)
      return true;
    });

    return () => subscription.remove();
  }, [fallbackRoute]);
}
