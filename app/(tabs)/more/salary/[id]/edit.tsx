import * as React from 'react';
import { useState, useEffect } from 'react';
import { View, Pressable, ScrollView, Keyboard } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { ChevronLeft, User, Briefcase, Phone, Wallet, AlertCircle, UserX, UserCheck } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { AlertModal } from '@/components/shared/alert-modal';
import { useEmployee, useUpdateEmployee } from '@/hooks/useEmployees';
import { useSettings } from '@/hooks/useSettings';
import { useFormBackHandler } from '@/hooks/useFormBackHandler';
import { useTranslation } from '@/lib/i18n';
import { validateEmployeeForm, formatSalaryTypeBadgeText } from '@/components/salary/salary-summary';
import { PageHeader } from '@/components/shared/page-header';
import { cn } from '@/lib/utils';

const SALARY_TYPES = ['monthly', 'weekly', 'daily'] as const;

export default function EditEmployee() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: employee, isLoading } = useEmployee(id);
  const { data: settings } = useSettings();
  const symbol = settings?.currency_symbol ?? '₹';
  useFormBackHandler(`/more/salary/${id}`);

  const updateEmployee = useUpdateEmployee();

  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [phone, setPhone] = useState('');
  const [salaryType, setSalaryType] = useState<(typeof SALARY_TYPES)[number]>('monthly');
  const [baseSalary, setBaseSalary] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [initialised, setInitialised] = useState(false);
  const [showDeactivateModal, setShowDeactivateModal] = useState(false);

  // Pre-populate once employee data arrives
  if (employee && !initialised) {
    setName(employee.name ?? '');
    setRole(employee.role ?? '');
    setPhone(employee.phone ?? '');
    setSalaryType((employee.salaryType as any) ?? 'monthly');
    setBaseSalary(employee.baseSalary ? String(employee.baseSalary) : '');
    setInitialised(true);
  }

  if (isLoading || !employee) {
    return (
      <Screen>
        <Text className="text-muted-foreground text-center mt-10">{t('salary.loadingDetails')}</Text>
      </Screen>
    );
  }

  async function submit() {
    setError(null);
    const validation = validateEmployeeForm({ name, baseSalary }, t);
    if (!validation.valid) {
      setError(validation.reason || t('common.error'));
      return;
    }

    try {
      await updateEmployee.mutateAsync({
        id: employee!.id,
        data: {
          name: name.trim(),
          role: role.trim() || null,
          phone: phone.trim() || null,
          salaryType,
          baseSalary: parseFloat(baseSalary),
        },
      });
      router.back();
    } catch (err: any) {
      setError(err?.message || t('common.error'));
    }
  }

  async function toggleActiveStatus() {
    try {
      await updateEmployee.mutateAsync({
        id: employee!.id,
        data: {
          isActive: !employee!.isActive,
        },
      });
      setShowDeactivateModal(false);
      router.back();
    } catch (err: any) {
      setError(err?.message || t('common.error'));
    }
  }

  return (
    <Screen>
      <PageHeader 
        title={t('salary.editEmployeeProfile')} 
        showBack
        onBack={() => router.back()}
        className="px-4 pb-3 border-b border-border"
      />

      <ScrollView className="flex-1" contentContainerClassName="px-4 py-4" keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive">
        {/* Basic Information */}
        <Card className="p-4 rounded-card bg-card border border-border mb-4 shadow-sm">
          <Text className="text-sm font-semibold text-foreground mb-3 flex-row items-center">
            {t('salary.basicStaffInfo')}
          </Text>

          <View className="mb-4">
            <View className="flex-row items-center gap-1.5 mb-1.5">
              <Icon as={User} size={14} className="text-muted-foreground" />
              <Text className="text-xs font-semibold text-muted-foreground">
                {t('salary.fullName')} <Text className="text-destructive">*</Text>
              </Text>
            </View>
            <Input
              value={name}
              onChangeText={setName}
              placeholder={t('salary.fullNamePlaceholder')}
              className="rounded-xl border border-border px-3.5 py-2.5 text-sm"
            />
          </View>

          <View className="mb-4">
            <View className="flex-row items-center gap-1.5 mb-1.5">
              <Icon as={Briefcase} size={14} className="text-muted-foreground" />
              <Text className="text-xs font-semibold text-muted-foreground">{t('salary.jobTitle')}</Text>
            </View>
            <Input
              value={role}
              onChangeText={setRole}
              placeholder={t('salary.jobTitlePlaceholder')}
              className="rounded-xl border border-border px-3.5 py-2.5 text-sm"
            />
          </View>

          <View>
            <View className="flex-row items-center gap-1.5 mb-1.5">
              <Icon as={Phone} size={14} className="text-muted-foreground" />
              <Text className="text-xs font-semibold text-muted-foreground">{t('salary.phoneNumber')}</Text>
            </View>
            <Input
              value={phone}
              onChangeText={setPhone}
              placeholder="+1 234 567 890"
              keyboardType="phone-pad"
              className="rounded-xl border border-border px-3.5 py-2.5 text-sm"
            />
          </View>
        </Card>

        {/* Compensation & Salary */}
        <Card className="p-4 rounded-card bg-card border border-border mb-4 shadow-sm">
          <Text className="text-sm font-semibold text-foreground mb-3 flex-row items-center">
            {t('salary.compensationStructure')}
          </Text>

          <View className="mb-4">
            <Text className="text-xs font-semibold text-muted-foreground mb-2">
              {t('salary.salaryFrequency')}
            </Text>
            <View className="flex-row gap-2">
              {SALARY_TYPES.map((typeKey) => (
                <Pressable
                  key={typeKey}
                  onPress={() => setSalaryType(typeKey)}
                  className={cn( 'flex-1 items-center rounded-xl border py-2.5 px-2 active:opacity-90', salaryType === typeKey ? 'border-primary bg-primary/10' : 'border-border bg-muted', )}
                >
                  <Text
                    className={cn( 'text-xs font-semibold', salaryType === typeKey ? 'text-primary font-bold' : 'text-muted-foreground', )}
                  >
                    {formatSalaryTypeBadgeText(typeKey, t)}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View>
            <View className="flex-row items-center gap-1.5 mb-1.5">
              <Icon as={Wallet} size={14} className="text-muted-foreground" />
              <Text className="text-xs font-semibold text-muted-foreground">
                {t('salary.basePayAmount', { symbol })} <Text className="text-destructive">*</Text>
              </Text>
            </View>
            <Input
              value={baseSalary}
              onChangeText={setBaseSalary}
              placeholder="0.00"
              keyboardType="decimal-pad"
              className="rounded-xl border border-border px-3.5 py-2.5 text-sm"
            />
          </View>
        </Card>

        {/* Deactivate Option */}
        <Card className="p-4 rounded-card bg-card border border-border mb-6 shadow-sm">
          <Text className="text-sm font-semibold text-foreground mb-1">
            {t('salary.employmentStatus')}
          </Text>
          <Text className="text-xs text-muted-foreground mb-3">
            {employee.isActive
              ? t('salary.activeEmployee')
              : t('salary.deactivatedEmployee')}
          </Text>

          <Pressable
            onPress={() => setShowDeactivateModal(true)}
            className={cn(
              'flex-row items-center justify-center gap-2 p-3.5 rounded-2xl border active:opacity-90',
              employee.isActive ? 'border-destructive/20 bg-destructive/10' : 'border-primary/20 bg-primary/10'
            )}
          >
            {employee.isActive ? (
              <>
                <Icon as={UserX} size={16} className="text-destructive" />
                <Text className="text-xs font-semibold text-destructive">
                  {t('salary.deactivateEmployee')}
                </Text>
              </>
            ) : (
              <>
                <Icon as={UserCheck} size={16} className="text-primary" />
                <Text className="text-xs font-semibold text-primary">
                  {t('salary.reactivateEmployee')}
                </Text>
              </>
            )}
          </Pressable>
        </Card>

        {/* Error Alert */}
        {error && (
          <View className="flex-row items-center gap-2 p-3 rounded-xl bg-destructive/10 border border-destructive/20 mb-4">
            <Icon as={AlertCircle} size={16} className="text-destructive" />
            <Text className="text-xs font-medium text-destructive flex-1">{error}</Text>
          </View>
        )}

        {/* Save Button */}
        <Button
          onPress={submit}
          loading={updateEmployee.isPending}
          className="rounded-2xl h-12 bg-primary active:opacity-90 shadow-sm"
        >
          <Text className="font-semibold text-primary-foreground">{t('common.save')}</Text>
        </Button>
      </ScrollView>

      {/* Deactivate/Reactivate Confirmation Modal */}
      <AlertModal
        visible={showDeactivateModal}
        title={employee.isActive ? t('salary.deactivateEmployee') : t('salary.reactivateEmployee')}
        message={
          employee.isActive
            ? t('salary.deactivateWarning')
            : t('salary.reactivateWarning')
        }
        type={employee.isActive ? 'warning' : 'info'}
        confirmText={employee.isActive ? t('salary.deactivate') : t('salary.reactivate')}
        cancelText={t('common.cancel')}
        onConfirm={toggleActiveStatus}
        onCancel={() => setShowDeactivateModal(false)}
      />
    </Screen>
  );
}
