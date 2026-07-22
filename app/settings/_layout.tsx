import { Stack } from 'expo-router';

export default function SettingsLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="printer" />
      <Stack.Screen name="app-lock" />
      <Stack.Screen name="set-pin" options={{ presentation: 'modal', gestureEnabled: false }} />
      <Stack.Screen name="backup" />
    </Stack>
  );
}
