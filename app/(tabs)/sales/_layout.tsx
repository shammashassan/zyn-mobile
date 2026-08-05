import React from 'react';
import { Stack } from 'expo-router';

export default function SalesLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen
        name="new-walkin"
        options={{
          presentation: 'modal',
          tabBarStyle: { display: 'none' },
        } as any}
      />
      <Stack.Screen
        name="new-b2b"
        options={{
          presentation: 'modal',
          tabBarStyle: { display: 'none' },
        } as any}
      />
      <Stack.Screen
        name="[id]"
        options={{
          tabBarStyle: { display: 'none' },
        } as any}
      />
    </Stack>
  );
}
