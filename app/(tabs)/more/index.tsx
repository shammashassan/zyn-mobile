import * as React from 'react';
import { useState } from 'react';
import { View, Pressable } from 'react-native';
import { router } from 'expo-router';
import { useColorScheme } from 'nativewind';
import {
  ShoppingCart,
  Users,
  Factory,
  Receipt,
  UserCog,
  BarChart3,
  Settings as SettingsIcon,
} from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { AlertModal } from '@/components/shared/alert-modal';

const LIVE_MODULES = [
  { key: 'purchases', label: 'Purchases', icon: ShoppingCart, href: '/more/purchases' as const },
  { key: 'customers', label: 'Customers', icon: Users, href: '/more/customers' as const },
  { key: 'suppliers', label: 'Suppliers', icon: Factory, href: '/more/suppliers' as const },
  { key: 'expenses', label: 'Expenses', icon: Receipt, href: '/more/expenses' as const },
  { key: 'salary', label: 'Salary', icon: UserCog, href: '/more/salary' as const },
  { key: 'reports', label: 'Reports', icon: BarChart3, href: '/more/reports' as const },
];

const UPCOMING_MODULES: { key: string; label: string; icon: typeof ShoppingCart; phase: number }[] = [];

export default function MoreIndex() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const [upcomingInfo, setUpcomingInfo] = useState<{ title: string; message: string } | null>(null);

  const iconColor = isDark ? '#60a5fa' : '#2563eb';

  return (
    <Screen>
      <View className="px-4 pt-4 pb-2">
        <Text className="text-2xl font-bold">More</Text>
      </View>

      <View className="flex-row flex-wrap gap-3 px-4">
        {LIVE_MODULES.map((m) => (
          <Pressable
            key={m.key}
            onPress={() => router.push(m.href)}
            className="w-[47%] items-center rounded-card border border-border dark:border-border-dark bg-white dark:bg-surface-dark py-6 shadow-sm shadow-black/5"
          >
            <m.icon size={24} color={iconColor} />
            <Text className="mt-2 font-medium">{m.label}</Text>
          </Pressable>
        ))}

        {UPCOMING_MODULES.map((m) => (
          <Pressable
            key={m.key}
            onPress={() =>
              setUpcomingInfo({
                title: m.label,
                message: `${m.label} arrives in Phase ${m.phase} of the build.`,
              })
            }
            className="w-[47%] items-center rounded-card border border-border dark:border-border-dark bg-white dark:bg-surface-dark py-6 opacity-60 shadow-sm shadow-black/5"
          >
            <m.icon size={24} color="#64748b" />
            <Text className="mt-2 font-medium">{m.label}</Text>
            <Text className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">Phase {m.phase}</Text>
          </Pressable>
        ))}

        <Pressable
          onPress={() => router.push('/settings')}
          className="w-[47%] items-center rounded-card border border-primary/30 dark:border-primary/40 bg-primary-light dark:bg-surface-dark py-6 shadow-sm shadow-black/5"
        >
          <SettingsIcon size={24} color={iconColor} />
          <Text className="mt-2 font-medium text-primary dark:text-blue-400">Settings</Text>
        </Pressable>
      </View>

      {upcomingInfo && (
        <AlertModal
          visible={!!upcomingInfo}
          title={upcomingInfo.title}
          message={upcomingInfo.message}
          type="info"
          confirmText="OK"
          onConfirm={() => setUpcomingInfo(null)}
        />
      )}
    </Screen>
  );
}
