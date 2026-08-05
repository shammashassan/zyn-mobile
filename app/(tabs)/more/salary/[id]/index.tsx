import * as React from 'react';
import { View, Pressable } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { ChevronLeft, Wallet, Phone, Calendar, History, Pencil } from 'lucide-react-native';
import { ScrollScreen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Icon } from '@/components/ui/icon';
import { useEmployee, useEmployeeSalaryHistory } from '@/hooks/useEmployees';
import { useSettings } from '@/hooks/useSettings';
import { useTranslation } from '@/lib/i18n';
import { formatMoney } from '@/lib/currency';
import { formatSalaryTypeBadgeText } from '@/components/salary/salary-summary';
import { format } from 'date-fns';
import { PageHeader } from '@/components/shared/page-header';

export default function EmployeeProfile() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: employee, isLoading } = useEmployee(id);
  const { data: history } = useEmployeeSalaryHistory(id);
  const { data: settings } = useSettings();
  const symbol = settings?.currency_symbol ?? '₹';

  if (!employee) {
    return (
      <ScrollScreen>
        <Text className="text-muted-foreground text-center mt-10">{t('salary.loadingDetails')}</Text>
      </ScrollScreen>
    );
  }

  const initials = employee.name
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <ScrollScreen contentContainerClassName="px-4 py-3">
      <PageHeader
        title={employee.name}
        subtitle={`${employee.role || t('salary.staffMember')} · ${t('salary.payrollProfile')}`}
        showBack
        actionIcon={Pencil}
        actionVariant="outline"
        actionLabel={t('salary.editEmployeeBtn')}
        onAction={() => router.push(`/more/salary/${employee.id}/edit` as any)}
        onBack={() => router.navigate('/(tabs)/more/salary')}
        className="px-0 pb-3"
      />

      {/* Profile Hero Card */}
      <Card className="p-5 rounded-card bg-card border border-border mb-4 shadow-sm">
        <View className="flex-row items-center gap-4">
          <View className="h-16 w-16 rounded-2xl bg-primary/10 items-center justify-center border border-primary/20">
            <Text className="font-extrabold text-2xl text-primary">{initials}</Text>
          </View>
          <View className="flex-1">
            <Text className="text-xl font-extrabold text-foreground">{employee.name}</Text>
            {employee.role && (
              <Badge variant="secondary" className="mt-1 self-start py-0.5 px-2.5">
                <Text className="text-xs font-semibold text-muted-foreground">{employee.role}</Text>
              </Badge>
            )}
          </View>
        </View>

        <View className="h-px bg-border my-4" />

        <View className="gap-2">
          {employee.phone && (
            <View className="flex-row items-center gap-2">
              <Icon as={Phone} size={14} className="text-muted-foreground" />
              <Text className="text-xs font-medium text-muted-foreground">{employee.phone}</Text>
            </View>
          )}
          {employee.joinDate && (
            <View className="flex-row items-center gap-2">
              <Icon as={Calendar} size={14} className="text-muted-foreground" />
              <Text className="text-xs text-muted-foreground">
                {t('salary.joinedDate', { date: format(employee.joinDate, 'dd MMMM yyyy') })}
              </Text>
            </View>
          )}
        </View>
      </Card>

      {/* Salary Compensation Hero Card */}
      <Card className="p-5 rounded-card bg-card border border-border mb-4 shadow-sm">
        <View className="flex-row items-center justify-between">
          <View>
            <Text className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {t('salary.baseCompensation')}
            </Text>
            <Text className="text-3xl font-black text-foreground mt-1">
              {formatMoney(employee.baseSalary, symbol)}
            </Text>
          </View>
          <Badge className="bg-primary/10 border-primary/20 px-3 py-1">
            <Text className="text-xs font-bold text-primary capitalize">
              {formatSalaryTypeBadgeText(employee.salaryType, t)}
            </Text>
          </Badge>
        </View>

        <Button
          className="mt-5 rounded-2xl h-12 bg-primary active:opacity-90 shadow-sm"
          onPress={() => router.push(`/more/salary/${employee.id}/pay`)}
        >
          <View className="flex-row items-center justify-center gap-2">
            <Icon as={Wallet} size={18} className="text-primary-foreground" />
            <Text className="font-bold text-primary-foreground text-base">{t('salary.paySalary')}</Text>
          </View>
        </Button>
      </Card>

      {/* Payment History Section */}
      <View className="mb-8">
        <View className="flex-row items-center justify-between mb-3 px-1">
          <View className="flex-row items-center gap-2">
            <Icon as={History} size={18} className="text-primary" />
            <Text className="text-base font-bold text-foreground">{t('salary.payrollHistory')}</Text>
          </View>
          <Text className="text-xs text-muted-foreground">{t('salary.paymentsCount', { count: history?.length ?? 0 })}</Text>
        </View>

        <Card className="p-4 rounded-card bg-card border border-border shadow-sm">
          {(history?.length ?? 0) === 0 ? (
            <View className="py-8 items-center justify-center">
              <Text className="text-sm font-medium text-muted-foreground">{t('salary.noPaymentsYet')}</Text>
              <Text className="text-xs text-muted-foreground text-center mt-1">
                {t('salary.paySalarySub')}
              </Text>
            </View>
          ) : (
            history?.map((h, idx) => (
              <View
                key={h.id}
                className={
                  idx < (history?.length ?? 0) - 1
                    ? 'flex-row items-center justify-between py-3 border-b border-border'
                    : 'flex-row items-center justify-between py-3'
                }
              >
                <View>
                  <Text className="font-bold text-sm text-foreground">{h.periodLabel}</Text>
                  <Text className="text-xs text-muted-foreground mt-0.5">
                    {t('salary.paidOn', { date: format(h.paymentDate, 'dd MMM yyyy'), method: h.paymentMethod })}
                  </Text>
                </View>

                <View className="items-end">
                  <Text className="font-extrabold text-base text-primary">
                    {formatMoney(h.netSalary, symbol)}
                  </Text>
                  <Badge variant="outline" className="mt-0.5 border-primary/30 bg-primary/10">
                    <Text className="text-[10px] font-semibold text-primary">{t('salary.paidStatus')}</Text>
                  </Badge>
                </View>
              </View>
            ))
          )}
        </Card>
      </View>
    </ScrollScreen>
  );
}
