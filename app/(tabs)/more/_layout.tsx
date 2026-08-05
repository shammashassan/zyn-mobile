import React from 'react';
import { Stack } from 'expo-router';

const hideTabBar = { tabBarStyle: { display: 'none' as const } } as any;
const modalHideTabBar = { presentation: 'modal' as const, tabBarStyle: { display: 'none' as const } } as any;

export default function MoreLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="customers/index" options={hideTabBar} />
      <Stack.Screen name="customers/new" options={modalHideTabBar} />
      <Stack.Screen name="customers/[id]/index" options={hideTabBar} />
      <Stack.Screen name="customers/[id]/statement" options={hideTabBar} />
      <Stack.Screen name="suppliers/index" options={hideTabBar} />
      <Stack.Screen name="suppliers/new" options={modalHideTabBar} />
      <Stack.Screen name="suppliers/[id]/index" options={hideTabBar} />
      <Stack.Screen name="suppliers/[id]/statement" options={hideTabBar} />
      <Stack.Screen name="purchases/index" options={hideTabBar} />
      <Stack.Screen name="purchases/new" options={modalHideTabBar} />
      <Stack.Screen name="purchases/[id]" options={hideTabBar} />
      <Stack.Screen name="expenses/index" options={hideTabBar} />
      <Stack.Screen name="expenses/new" options={modalHideTabBar} />
      <Stack.Screen name="expenses/[id]/edit" options={modalHideTabBar} />
      <Stack.Screen name="salary/index" options={hideTabBar} />
      <Stack.Screen name="salary/new" options={modalHideTabBar} />
      <Stack.Screen name="salary/[id]/index" options={hideTabBar} />
      <Stack.Screen name="salary/[id]/pay" options={modalHideTabBar} />
      <Stack.Screen name="reports/index" options={hideTabBar} />
    </Stack>
  );
}
