import { Redirect } from 'expo-router';

/**
 * Route placeholder for center Quick Sale button in the bottom tab dock.
 * Immediately redirects to /sales/new-walkin if reached directly via navigation.
 */
export default function QuickSaleTabScreen() {
  return <Redirect href="/sales/new-walkin" />;
}
