import * as React from 'react';
import { useState, useMemo } from 'react';
import { View, FlatList, Pressable } from 'react-native';
import { router } from 'expo-router';
import { Plus, UserCog, Search, Wallet, Phone, ChevronRight, Users } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Icon } from '@/components/ui/icon';
import { useEmployees } from '@/hooks/useEmployees';
import { useSettings } from '@/hooks/useSettings';
import { useTranslation } from '@/lib/i18n';
import { formatMoney } from '@/lib/currency';
import { calculatePayrollHealth, formatSalaryTypeBadgeText } from '@/components/salary/salary-summary';
import { PageHeader } from '@/components/shared/page-header';
import { StatCard, StatGroup } from '@/components/shared/stat-card';

export default function EmployeesIndex() {
  const { t } = useTranslation();
  const { data: employees, isLoading } = useEmployees();
  const { data: settings } = useSettings();
  const symbol = settings?.currency_symbol ?? '₹';
  const [searchQuery, setSearchQuery] = useState('');

  const payrollHealth = useMemo(() => {
    return calculatePayrollHealth(employees ?? []);
  }, [employees]);

  const filteredEmployees = useMemo(() => {
    if (!employees) return [];
    if (!searchQuery.trim()) return employees;
    const query = searchQuery.toLowerCase().trim();
    return employees.filter(
      (e) =>
        e.name.toLowerCase().includes(query) ||
        (e.role && e.role.toLowerCase().includes(query)) ||
        (e.phone && e.phone.includes(query)),
    );
  }, [employees, searchQuery]);

  return (
    <Screen>
      <PageHeader
        title={t('salary.staffAndSalaries')}
        subtitle={t('salary.activeTeamMembers', { count: payrollHealth.activeCount })}
        showBack
        onBack={() => router.navigate('/(tabs)/more')}
        actionIcon={Plus}
        onAction={() => router.push('/more/salary/new')}
        actionLabel={t('salary.addEmployeeBtn')}
      />

      <View className="px-4 pt-1">
        <Text className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground mb-2">
          {t('salary.payrollMetrics')}
        </Text>
      </View>

      <StatGroup className="py-0 mb-3">
        <StatCard
          label={t('salary.monthlyPayroll')}
          value={formatMoney(payrollHealth.totalMonthlyPayroll, symbol)}
          icon={Wallet}
          tone="primary"
        />
        <StatCard
          label={t('salary.teamSize')}
          value={t('salary.staffCount', { count: payrollHealth.activeCount })}
          icon={Users}
          tone="success"
        />
      </StatGroup>

      {/* Search Input */}
      <View className="px-4 mb-3">
        <Text className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground mb-2">
          {t('salary.searchStaffDirectory')}
        </Text>
        <View className="flex-row items-center gap-2 rounded-2xl border border-border bg-card px-3 shadow-sm">
          <Icon as={Search} size={16} className="text-muted-foreground" />
          <Input
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={t('salary.searchPlaceholder')}
            className="h-11 flex-1 border-0 bg-transparent px-0 text-sm font-medium shadow-none"
          />
        </View>
      </View>

      <View className="px-4 pt-1 pb-1">
        <Text className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
          {t('salary.staffRoster', { count: filteredEmployees?.length ?? 0 })}
        </Text>
      </View>

      {/* Employee List */}
      <FlatList
        data={filteredEmployees}
        keyExtractor={(e) => e.id}
        contentContainerClassName="px-4 pb-8"
        ListEmptyComponent={
          !isLoading ? (
            <Card className="items-center py-12 px-4 rounded-card bg-card border border-border mt-2">
              <View className="h-14 w-14 rounded-full bg-muted items-center justify-center mb-3">
                <Icon as={UserCog} size={28} className="text-muted-foreground" />
              </View>
              <Text className="text-base font-semibold text-foreground">
                {searchQuery ? t('salary.noMatchingEmployees') : t('salary.noEmployeesYet')}
              </Text>
              <Text className="text-xs text-muted-foreground text-center mt-1 max-w-[240px]">
                {searchQuery
                  ? t('salary.noMatchingSub')
                  : t('salary.noEmployeesSub')}
              </Text>
              {!searchQuery && (
                <Pressable
                  onPress={() => router.push('/more/salary/new')}
                  className="mt-4 px-4 py-2.5 rounded-xl bg-primary flex-row items-center gap-2 active:opacity-90"
                >
                  <Icon as={Plus} size={16} className="text-primary-foreground" />
                  <Text className="text-sm font-semibold text-primary-foreground">{t('salary.addFirstEmployee')}</Text>
                </Pressable>
              )}
            </Card>
          ) : null
        }
        renderItem={({ item }) => {
          const initials = item.name
            .split(' ')
            .map((n) => n[0])
            .slice(0, 2)
            .join('')
            .toUpperCase();

          return (
            <Pressable
              onPress={() => router.push(`/more/salary/${item.id}`)}
              className="mb-3 active:opacity-95"
            >
              <Card className="p-4 rounded-card bg-card border border-border flex-row items-center justify-between shadow-sm">
                <View className="flex-row items-center gap-3.5 flex-1">
                  <View className="h-11 w-11 rounded-2xl bg-primary/10 items-center justify-center border border-primary/20">
                    <Text className="font-bold text-base text-primary">{initials}</Text>
                  </View>
                  <View className="flex-1">
                    <Text className="font-bold text-base text-foreground">{item.name}</Text>
                    <View className="flex-row items-center gap-2 mt-0.5 flex-wrap">
                      {item.role && (
                        <Text className="text-xs font-medium text-muted-foreground">
                          {item.role}
                        </Text>
                      )}
                      {item.phone && (
                        <View className="flex-row items-center gap-1">
                          <Icon as={Phone} size={10} className="text-muted-foreground" />
                          <Text className="text-xs text-muted-foreground">{item.phone}</Text>
                        </View>
                      )}
                    </View>
                  </View>
                </View>

                <View className="items-end ml-2">
                  <Text className="font-bold text-base text-foreground">
                    {formatMoney(item.baseSalary, symbol)}
                  </Text>
                  <Badge variant="secondary" className="mt-0.5 py-0 px-2">
                    <Text className="text-[10px] font-semibold capitalize text-muted-foreground">
                      {formatSalaryTypeBadgeText(item.salaryType, t)}
                    </Text>
                  </Badge>
                </View>

                <Icon as={ChevronRight} size={18} className="text-muted-foreground ml-2" />
              </Card>
            </Pressable>
          );
        }}
      />
    </Screen>
  );
}
