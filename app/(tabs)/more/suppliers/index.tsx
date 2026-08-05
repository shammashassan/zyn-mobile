import * as React from 'react';
import { useState } from 'react';
import { View, FlatList, Pressable } from 'react-native';
import { router } from 'expo-router';
import { Search, Plus, Factory, ChevronLeft, ChevronRight, Phone, User, Receipt, Wallet } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Input } from '@/components/ui/input';
import { Icon } from '@/components/ui/icon';
import { useSuppliers } from '@/hooks/useSuppliers';
import { useSettings } from '@/hooks/useSettings';
import { useTranslation } from '@/lib/i18n';
import {
  calculateSupplierTotals,
  formatSupplierBalanceBadgeText,
} from '@/components/suppliers/supplier-summary';
import { formatMoney } from '@/lib/currency';
import { PageHeader } from '@/components/shared/page-header';
import { StatCard, StatGroup } from '@/components/shared/stat-card';
import { cn } from '@/lib/utils';

export default function SuppliersIndex() {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const { data: suppliers, isLoading } = useSuppliers({ search });
  const { data: settings } = useSettings();
  const symbol = settings?.currency_symbol ?? '₹';

  const totals = calculateSupplierTotals(suppliers ?? []);

  return (
    <Screen>
      <PageHeader
        title={t('more.suppliers')}
        subtitle={t('suppliers.registeredVendors', { count: totals.totalSuppliers })}
        showBack
        onBack={() => router.navigate('/(tabs)/more')}
        actionIcon={Plus}
        onAction={() => router.push('/more/suppliers/new')}
        actionLabel={t('suppliers.addSupplierBtn')}
      />

      <View className="px-4 pt-1">
        <Text className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground mb-2">
          {t('suppliers.vendorMetrics')}
        </Text>
      </View>

      <StatGroup className="py-0 mb-3">
        <StatCard
          label={t('suppliers.vendors')}
          value={String(totals.totalSuppliers)}
          icon={Factory}
          tone="primary"
        />
        <StatCard
          label={t('suppliers.payables')}
          value={formatMoney(totals.totalOwed, symbol)}
          icon={Receipt}
          tone="warning"
        />
        <StatCard
          label={t('suppliers.vendorCredit')}
          value={formatMoney(totals.totalCredit, symbol)}
          icon={Wallet}
          tone="success"
        />
      </StatGroup>

      {/* Search Bar */}
      <View className="px-4 mb-3">
        <Text className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground mb-2">
          {t('suppliers.searchDirectory')}
        </Text>
        <View className="flex-row items-center gap-2 rounded-2xl border border-border bg-card px-3 shadow-sm">
          <Icon as={Search} size={16} className="text-muted-foreground" />
          <Input
            accessibilityLabel={t('suppliers.searchDirectory')}
            placeholder={t('suppliers.searchPlaceholder')}
            value={search}
            onChangeText={setSearch}
            className="h-11 flex-1 border-0 bg-transparent px-0 text-sm font-medium shadow-none"
          />
        </View>
      </View>

      <View className="px-4 pt-1 pb-1">
        <Text className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
          {t('suppliers.registeredSuppliers', { count: suppliers?.length ?? 0 })}
        </Text>
      </View>

      {/* Supplier List */}
      <FlatList
        data={suppliers ?? []}
        keyExtractor={(s) => s.id}
        contentContainerClassName="px-4 pt-2 pb-8 gap-2.5"
        ListEmptyComponent={
          !isLoading ? (
            <View className="items-center justify-center py-16 px-6">
              <View className="h-18 w-18 rounded-full bg-muted items-center justify-center mb-3 p-4">
                <Icon as={Factory} size={36} className="text-muted-foreground" />
              </View>
              <Text className="text-lg font-bold text-foreground text-center">
                {t('suppliers.noSuppliersFound')}
              </Text>
              <Text className="text-xs text-muted-foreground text-center mt-1 mb-4">
                {t('suppliers.noSuppliersSub')}
              </Text>
              <Pressable
                onPress={() => router.push('/more/suppliers/new')}
                className="px-5 py-2.5 rounded-2xl bg-primary active:scale-95"
              >
                <Text className="text-xs font-bold text-primary-foreground">{t('suppliers.addNewSupplier')}</Text>
              </Pressable>
            </View>
          ) : null
        }
        renderItem={({ item }) => {
          const initials = item.name.slice(0, 2).toUpperCase();
          const isOwed = item.balance < 0;
          const hasCredit = item.balance > 0;

          return (
            <Pressable
              onPress={() => router.push(`/more/suppliers/${item.id}`)}
              className="rounded-3xl border border-border bg-card p-4 shadow-sm active:scale-98"
            >
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-3 flex-1 pr-2">
                  <View className="h-11 w-11 rounded-2xl bg-primary/10 items-center justify-center">
                    <Text className="text-sm font-bold text-primary">{initials}</Text>
                  </View>

                  <View className="flex-1">
                    <Text className="font-bold text-base text-foreground" numberOfLines={1}>
                      {item.name}
                    </Text>
                    <View className="flex-row items-center gap-2 mt-0.5">
                      {item.contactPerson && (
                        <View className="flex-row items-center gap-1">
                          <Icon as={User} size={12} className="text-muted-foreground" />
                          <Text className="text-xs font-medium text-muted-foreground">
                            {item.contactPerson}
                          </Text>
                        </View>
                      )}
                      {item.phone && (
                        <View className="flex-row items-center gap-1">
                          <Icon as={Phone} size={12} className="text-muted-foreground" />
                          <Text className="text-xs font-medium text-muted-foreground">
                            {item.phone}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                </View>

                <View className="flex-row items-center gap-2 shrink-0">
                  <View
                    className={cn( 'rounded-full px-2.5 py-1', isOwed ? 'bg-warning/10' : hasCredit ? 'bg-primary/10' : 'bg-muted' )}
                  >
                    <Text
                      numberOfLines={1}
                      className={cn( 'text-[11px] font-bold text-center', isOwed ? 'text-warning' : hasCredit ? 'text-primary' : 'text-muted-foreground' )}
                    >
                      {formatSupplierBalanceBadgeText(item.balance, symbol, t)}
                    </Text>
                  </View>
                  <Icon as={ChevronRight} size={18} className="text-muted-foreground" />
                </View>
              </View>
            </Pressable>
          );
        }}
      />
    </Screen>
  );
}
