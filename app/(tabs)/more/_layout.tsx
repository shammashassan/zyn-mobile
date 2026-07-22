import { Stack } from 'expo-router';

export default function MoreLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="customers/index" />
      <Stack.Screen name="customers/new" options={{ presentation: 'modal' }} />
      <Stack.Screen name="customers/[id]/index" />
      <Stack.Screen name="customers/[id]/statement" />
      <Stack.Screen name="suppliers/index" />
      <Stack.Screen name="suppliers/new" options={{ presentation: 'modal' }} />
      <Stack.Screen name="suppliers/[id]/index" />
      <Stack.Screen name="suppliers/[id]/statement" />
      <Stack.Screen name="purchases/index" />
      <Stack.Screen name="purchases/new" options={{ presentation: 'modal' }} />
      <Stack.Screen name="purchases/[id]" />
      <Stack.Screen name="expenses/index" />
      <Stack.Screen name="expenses/new" options={{ presentation: 'modal' }} />
      <Stack.Screen name="expenses/[id]/edit" options={{ presentation: 'modal' }} />
      <Stack.Screen name="salary/index" />
      <Stack.Screen name="salary/new" options={{ presentation: 'modal' }} />
      <Stack.Screen name="salary/[id]/index" />
      <Stack.Screen name="salary/[id]/pay" options={{ presentation: 'modal' }} />
      <Stack.Screen name="reports/index" />
    </Stack>
  );
}
