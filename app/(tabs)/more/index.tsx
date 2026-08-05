import * as React from 'react';
import { View, Pressable, ScrollView } from 'react-native';
import { router } from 'expo-router';
import {
  ShoppingCart,
  Users,
  Factory,
  Receipt,
  UserCog,
  BarChart3,
  Settings as SettingsIcon,
  ChevronRight,
  Truck,
  Handshake,
  Landmark,
  SlidersHorizontal,
} from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { PageHeader } from '@/components/shared/page-header';
import { useTranslation, type TranslationKey } from '@/lib/i18n';

const ICON_MAP = {
  purchases: ShoppingCart,
  customers: Users,
  suppliers: Factory,
  expenses: Receipt,
  salary: UserCog,
  reports: BarChart3,
  settings: SettingsIcon,
};

const SECTION_ICON_MAP: Record<string, typeof Truck> = {
  'operations': Truck,
  'relationships': Handshake,
  'financeAndTeam': Landmark,
  'system': SlidersHorizontal,
};

type MoreItemConfig = {
  key: string;
  labelKey: TranslationKey;
  subKey: TranslationKey;
  href: string;
};

type MoreGroupConfig = {
  groupKey: string;
  titleKey: TranslationKey;
  items: MoreItemConfig[];
};

const MORE_GROUPS: MoreGroupConfig[] = [
  {
    groupKey: 'operations',
    titleKey: 'more.operations',
    items: [
      { key: 'purchases', labelKey: 'more.purchases', subKey: 'more.purchasesSub', href: '/more/purchases' },
    ],
  },
  {
    groupKey: 'relationships',
    titleKey: 'more.relationships',
    items: [
      { key: 'customers', labelKey: 'more.customers', subKey: 'more.customersSub', href: '/more/customers' },
      { key: 'suppliers', labelKey: 'more.suppliers', subKey: 'more.suppliersSub', href: '/more/suppliers' },
    ],
  },
  {
    groupKey: 'financeAndTeam',
    titleKey: 'more.financeAndTeam',
    items: [
      { key: 'expenses', labelKey: 'more.expenses', subKey: 'more.expensesSub', href: '/more/expenses' },
      { key: 'salary', labelKey: 'more.salary', subKey: 'more.salarySub', href: '/more/salary' },
      { key: 'reports', labelKey: 'more.reports', subKey: 'more.reportsSub', href: '/more/reports' },
    ],
  },
  {
    groupKey: 'system',
    titleKey: 'more.system',
    items: [
      { key: 'settings', labelKey: 'more.settings', subKey: 'more.settingsSub', href: '/settings' },
    ],
  },
];

export default function MoreIndex() {
  const { t } = useTranslation();

  return (
    <Screen>
      <PageHeader
        title={t('more.moreAndTools')}
        subtitle={t('more.subtitle')}
      />

      <ScrollView className="flex-1" contentContainerClassName="px-4 py-3 pb-28">
        {MORE_GROUPS.map((group) => (
          <View key={group.groupKey} className="mb-6">
            <View className="flex-row items-center gap-1.5 mb-2.5 px-1">
              {(() => {
                const SectionIcon = SECTION_ICON_MAP[group.groupKey] ?? Truck;
                return <Icon as={SectionIcon} size={13} className="text-primary" />;
              })()}
              <Text className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
                {t(group.titleKey as any)}
              </Text>
            </View>

            <View className="gap-3">
              {group.items.map((item) => {
                const IconComp = ICON_MAP[item.key as keyof typeof ICON_MAP] || ShoppingCart;
                const label = t(item.labelKey);
                const subtitle = t(item.subKey);

                return (
                  <Pressable
                    key={item.key}
                    onPress={() => router.push(item.href as any)}
                    className="active:opacity-95"
                    accessibilityLabel={`Navigate to ${label}`}
                  >
                    <Card className="p-4 rounded-card bg-card border border-border flex-row items-center justify-between shadow-sm">
                      <View className="flex-row items-center gap-3.5 flex-1">
                        <View className="h-11 w-11 rounded-2xl bg-primary/10 items-center justify-center border border-primary/20">
                          <Icon as={IconComp} size={22} className="text-primary" />
                        </View>
                        <View className="flex-1">
                          <Text className="font-bold text-base text-foreground">
                            {label}
                          </Text>
                          <Text className="text-xs text-muted-foreground mt-0.5" numberOfLines={1}>
                            {subtitle}
                          </Text>
                        </View>
                      </View>

                      <Icon as={ChevronRight} size={18} className="text-muted-foreground ml-2" />
                    </Card>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}
