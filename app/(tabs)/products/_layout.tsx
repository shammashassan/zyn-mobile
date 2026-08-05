import React from 'react';
import { Stack } from 'expo-router';

export default function ProductsLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen
        name="new"
        options={{
          presentation: 'modal',
          tabBarStyle: { display: 'none' },
        } as any}
      />
      <Stack.Screen
        name="[id]/index"
        options={{
          tabBarStyle: { display: 'none' },
        } as any}
      />
      <Stack.Screen
        name="[id]/edit"
        options={{
          presentation: 'modal',
          tabBarStyle: { display: 'none' },
        } as any}
      />
    </Stack>
  );
}
