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
  Lock,
  Unlock,
  ShieldCheck,
} from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { PageHeader } from '@/components/shared/page-header';
import { useTranslation, type TranslationKey } from '@/lib/i18n';
import { useRoleStore } from '@/stores/roleStore';
import { OwnerPinModal } from '@/components/shared/owner-pin-modal';
import { cn } from '@/lib/utils';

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

const OWNER_ONLY_KEYS = new Set(['reports', 'settings', 'salary', 'purchases']);

export default function MoreIndex() {
  const { t } = useTranslation();
  const { isCashierMode, isOwnerUnlocked, lockOwnerSession } = useRoleStore();
  const [pinModalVisible, setPinModalVisible] = React.useState(false);
  const [pendingHref, setPendingHref] = React.useState<string | null>(null);

  function handleNavigate(itemKey: string, href: string) {
    if (isCashierMode && !isOwnerUnlocked && OWNER_ONLY_KEYS.has(itemKey)) {
      setPendingHref(href);
      setPinModalVisible(true);
      return;
    }
    router.push(href as any);
  }

  function handlePinSuccess() {
    if (pendingHref) {
      router.push(pendingHref as any);
      setPendingHref(null);
    }
  }

  return (
    <Screen>
      <PageHeader
        title={t('more.moreAndTools')}
        subtitle={t('more.subtitle')}
      />

      <ScrollView className="flex-1" contentContainerClassName="px-4 py-3 pb-28">
        {/* Cashier Mode Status Banner */}
        {isCashierMode && (
          <Pressable
            onPress={() => {
              if (isOwnerUnlocked) {
                lockOwnerSession();
              } else {
                setPendingHref(null);
                setPinModalVisible(true);
              }
            }}
            className={cn(
              'mb-5 p-3.5 rounded-2xl border flex-row items-center justify-between active:opacity-90',
              isOwnerUnlocked
                ? 'border-emerald-500/30 bg-emerald-500/10'
                : 'border-amber-500/30 bg-amber-500/10'
            )}
          >
            <View className="flex-row items-center gap-3 flex-1">
              <View
                className={cn(
                  'h-9 w-9 rounded-xl items-center justify-center',
                  isOwnerUnlocked ? 'bg-emerald-500/20' : 'bg-amber-500/20'
                )}
              >
                <Icon
                  as={isOwnerUnlocked ? Unlock : Lock}
                  size={18}
                  className={isOwnerUnlocked ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}
                />
              </View>
              <View className="flex-1">
                <Text
                  className={cn(
                    'font-bold text-xs',
                    isOwnerUnlocked ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300'
                  )}
                >
                  {isOwnerUnlocked ? 'Owner Access Unlocked' : 'Cashier Mode Active (Protected)'}
                </Text>
                <Text className="text-[11px] text-muted-foreground mt-0.5">
                  {isOwnerUnlocked
                    ? 'Session unlocked. Tap here to lock back into Cashier Mode.'
                    : 'Reports & settings are PIN-protected. Tap to enter Owner PIN.'}
                </Text>
              </View>
            </View>
          </Pressable>
        )}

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
                const isLockedForCashier = isCashierMode && !isOwnerUnlocked && OWNER_ONLY_KEYS.has(item.key);

                return (
                  <Pressable
                    key={item.key}
                    onPress={() => handleNavigate(item.key, item.href)}
                    className="active:opacity-95"
                    accessibilityLabel={`Navigate to ${label}`}
                  >
                    <Card className="p-4 rounded-card bg-card border border-border flex-row items-center justify-between shadow-sm">
                      <View className="flex-row items-center gap-3.5 flex-1">
                        <View className="h-11 w-11 rounded-2xl bg-primary/10 items-center justify-center border border-primary/20">
                          <Icon as={IconComp} size={22} className="text-primary" />
                        </View>
                        <View className="flex-1">
                          <View className="flex-row items-center gap-2">
                            <Text className="font-bold text-base text-foreground">
                              {label}
                            </Text>
                            {isLockedForCashier && (
                              <View className="flex-row items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-500/15">
                                <Icon as={Lock} size={10} className="text-amber-600 dark:text-amber-400" />
                                <Text className="text-[10px] font-bold text-amber-600 dark:text-amber-400">
                                  PIN
                                </Text>
                              </View>
                            )}
                          </View>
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

      <OwnerPinModal
        visible={pinModalVisible}
        onClose={() => {
          setPinModalVisible(false);
          setPendingHref(null);
        }}
        onSuccess={handlePinSuccess}
        title={t('settings.enterOwnerPin')}
        subtitle={t('settings.cashierModeSub')}
      />
    </Screen>
  );
}
