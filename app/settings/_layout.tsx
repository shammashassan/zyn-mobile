import { Stack } from 'expo-router';

export default function SettingsLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="account" />
      <Stack.Screen name="business" />
      <Stack.Screen name="tax" />
      <Stack.Screen name="receipt" />
      <Stack.Screen name="payment-qr" />
      <Stack.Screen name="counter" />
      <Stack.Screen name="cashier-security" />
      <Stack.Screen name="appearance" />
      <Stack.Screen name="printer" />
      <Stack.Screen name="set-pin" options={{ presentation: 'modal', gestureEnabled: false }} />
      <Stack.Screen name="backup" />
    </Stack>
  );
}
