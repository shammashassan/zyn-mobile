import * as React from 'react';
import { View, Pressable } from 'react-native';
import { router } from 'expo-router';
import { useColorScheme } from 'nativewind';
import { Receipt, FileText, History, ChevronRight } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Card } from '@/components/ui/card';

export default function SalesIndex() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';

  return (
    <Screen>
      <View className="px-4 pt-4 pb-2">
        <Text className="text-2xl font-bold text-neutral-900 dark:text-neutral-50">Sales</Text>
        <Text className="text-neutral-500 dark:text-neutral-400">What type of sale?</Text>
      </View>

      <View className="px-4 gap-3 mt-2">
        <SaleTypeOption
          icon={<Receipt size={22} color={isDark ? '#60a5fa' : '#2563eb'} />}
          title="Walk-in Sale"
          subtitle="Quick POS, no customer, thermal receipt"
          onPress={() => router.push('/(tabs)/sales/new-walkin')}
        />
        <SaleTypeOption
          icon={<FileText size={22} color={isDark ? '#60a5fa' : '#2563eb'} />}
          title="B2B / Invoice"
          subtitle="Customer linked, printable invoice"
          onPress={() => router.push('/(tabs)/sales/new-b2b')}
        />
        <SaleTypeOption
          icon={<History size={22} color={isDark ? '#60a5fa' : '#2563eb'} />}
          title="Sales History"
          subtitle="View all past sales"
          onPress={() => router.push('/(tabs)/sales/history' as never)}
        />
      </View>
    </Screen>
  );
}

function SaleTypeOption({
  icon,
  title,
  subtitle,
  onPress,
  disabled,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable onPress={onPress} disabled={disabled}>
      <Card className={disabled ? 'opacity-50' : ''}>
        <View className="flex-row items-center gap-3">
          <View className="h-11 w-11 items-center justify-center rounded-full bg-primary-light dark:bg-primary-dark/20">
            {icon}
          </View>
          <View className="flex-1">
            <Text className="font-semibold text-base text-neutral-900 dark:text-neutral-50">{title}</Text>
            <Text className="text-neutral-500 dark:text-neutral-400 text-sm">{subtitle}</Text>
          </View>
          {!disabled && <ChevronRight size={18} color="#94a3b8" />}
        </View>
      </Card>
    </Pressable>
  );
}
