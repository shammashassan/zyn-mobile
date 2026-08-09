import * as React from 'react';
import { useState, useEffect } from 'react';
import { View, Pressable, ScrollView, Keyboard } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import {
  ChevronLeft,
  Wallet,
  CheckCircle2,
  Plus,
  Minus,
  FileText,
  Printer,
} from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Icon } from '@/components/ui/icon';
import { PrintActionSheet } from '@/components/shared/print-action-sheet';
import { useEmployee, usePaySalary } from '@/hooks/useEmployees';
import { useSettings } from '@/hooks/useSettings';
import { useFormBackHandler } from '@/hooks/useFormBackHandler';
import { useTranslation } from '@/lib/i18n';
import { formatMoney } from '@/lib/currency';
import { formatSalaryTypeBadgeText } from '@/components/salary/salary-summary';
import { format } from 'date-fns';
import { PrinterService, type SalaryPaymentWithEmployee } from '@/services/printer.service';
import { generatePaySlipPDF, sharePDF, viewPDF } from '@/services/pdf.service';
import { PageHeader } from '@/components/shared/page-header';

const PAYMENT_METHODS = ['cash', 'bank', 'cheque'] as const;

export default function PaySalary() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: employee, isLoading } = useEmployee(id);
  const { data: settings } = useSettings();
  const symbol = settings?.currency_symbol ?? '₹';
  useFormBackHandler(`/more/salary/${id}`);

  const paySalary = usePaySalary();

  const [periodLabel, setPeriodLabel] = useState(format(new Date(), 'MMMM yyyy'));
  const [bonuses, setBonuses] = useState('0');
  const [deductions, setDeductions] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState<(typeof PAYMENT_METHODS)[number]>('bank');
  const [notes, setNotes] = useState('');
  const [success, setSuccess] = useState(false);
  const [keyboardOffset, setKeyboardOffset] = useState(0);

  // Print sheet state
  const [showPrintSheet, setShowPrintSheet] = useState(false);
  const [paidRecord, setPaidRecord] = useState<{
    id: string;
    netSalary: number;
    baseSalary: number;
    allowances: number;
    deductions: number;
    periodLabel: string;
    paymentDate: number;
    paymentMethod: string;
    notes?: string | null;
  } | null>(null);

  const base = employee?.baseSalary ?? 0;
  const bon = parseFloat(bonuses) || 0;
  const ded = parseFloat(deductions) || 0;
  const netSalary = Math.max(0, base + bon - ded);

  if (isLoading || !employee) {
    return (
      <Screen>
        <Text className="text-muted-foreground text-center mt-10">
          {t('salary.loadingDetails')}
        </Text>
      </Screen>
    );
  }

  async function handlePay() {
    const record = await paySalary.mutateAsync({
      employeeId: employee!.id,
      periodLabel: periodLabel.trim(),
      periodStart: Date.now(),
      periodEnd: Date.now(),
      baseSalary: base,
      bonuses: bon,
      deductions: ded,
      paymentMethod,
      notes: notes.trim() || undefined,
    });

    setPaidRecord({
      id: record.id,
      netSalary,
      baseSalary: base,
      allowances: bon,
      deductions: ded,
      periodLabel: periodLabel.trim(),
      paymentDate: Date.now(),
      paymentMethod,
      notes: notes.trim() || null,
    });

    setSuccess(true);
  }

  if (success) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center p-6">
          <View className="h-20 w-20 rounded-full bg-primary/10 items-center justify-center mb-4">
            <Icon as={CheckCircle2} size={48} className="text-primary" />
          </View>
          <Text className="text-2xl font-black text-foreground text-center mb-1">
            {t('salary.disbursedTitle')}
          </Text>
          <Text className="text-sm text-muted-foreground text-center mb-6 max-w-[280px]">
            {t('salary.disbursedSub', { name: employee.name, period: periodLabel })}
          </Text>

          <Card className="w-full p-4 rounded-card bg-card border border-border mb-6">
            <View className="flex-row items-center justify-between mb-2 pb-2 border-b border-border">
              <Text className="text-xs text-muted-foreground">{t('salary.netSalaryAmount')}</Text>
              <Text className="text-lg font-black text-primary">
                {formatMoney(netSalary, symbol)}
              </Text>
            </View>
            <View className="flex-row items-center justify-between">
              <Text className="text-xs text-muted-foreground">{t('expenses.paymentMethod')}</Text>

              <Text className="text-xs font-bold text-foreground capitalize">
                {paymentMethod === 'cash' ? t('sales.cash') : paymentMethod === 'bank' ? t('salary.bankTransfer') : t('salary.cheque')}
              </Text>
            </View>
          </Card>

          {/* Action Buttons: Print / Share + Done */}
          <View className="w-full gap-3">
            <Button
              variant="outline"
              onPress={() => setShowPrintSheet(true)}
              className="h-12 rounded-2xl border-primary bg-primary/10 active:opacity-90 flex-row items-center justify-center gap-2"
            >
              <Icon as={Printer} size={18} className="text-primary" />
              <Text className="font-bold text-primary">{t('printer.printShareReceipt')}</Text>
            </Button>

            <Button
              onPress={() => router.replace(`/more/salary/${employee.id}`)}
              className="h-12 rounded-2xl bg-primary active:opacity-90"
            >
              <Text className="font-bold text-primary-foreground">{t('salary.doneBackToRoster')}</Text>
            </Button>
          </View>
        </View>

        {/* Print / Share Action Sheet */}
        {paidRecord && (
          <PrintActionSheet
            visible={showPrintSheet}
            onClose={() => setShowPrintSheet(false)}
            onPrintThermal={async () => {
              if (!employee || !paidRecord) return;
              const fullRecord: SalaryPaymentWithEmployee = {
                id: paidRecord.id,
                employeeId: employee.id,
                periodLabel: paidRecord.periodLabel,
                baseSalary: paidRecord.baseSalary,
                bonuses: paidRecord.allowances,
                deductions: paidRecord.deductions,
                netSalary: paidRecord.netSalary,
                paymentDate: paidRecord.paymentDate,
                paymentMethod: paidRecord.paymentMethod,
                notes: paidRecord.notes ?? null,
                createdAt: paidRecord.paymentDate,
                employee,
              } as SalaryPaymentWithEmployee;
              await PrinterService.printPaySlip(fullRecord);
            }}
            onViewPDF={async () => {
              if (!employee || !paidRecord) return;
              const fullRecord: SalaryPaymentWithEmployee = {
                id: paidRecord.id,
                employeeId: employee.id,
                periodLabel: paidRecord.periodLabel,
                baseSalary: paidRecord.baseSalary,
                bonuses: paidRecord.allowances,
                deductions: paidRecord.deductions,
                netSalary: paidRecord.netSalary,
                paymentDate: paidRecord.paymentDate,
                paymentMethod: paidRecord.paymentMethod,
                notes: paidRecord.notes ?? null,
                createdAt: paidRecord.paymentDate,
                employee,
              } as SalaryPaymentWithEmployee;
              const uri = await generatePaySlipPDF(fullRecord);
              await viewPDF(uri);
            }}
            onSharePDF={async () => {
              if (!employee || !paidRecord) return;
              const fullRecord = {
                id: paidRecord.id,
                employeeId: employee.id,
                periodLabel: paidRecord.periodLabel,
                baseSalary: paidRecord.baseSalary,
                bonuses: paidRecord.allowances,
                deductions: paidRecord.deductions,
                netSalary: paidRecord.netSalary,
                paymentDate: paidRecord.paymentDate,
                paymentMethod: paidRecord.paymentMethod,
                notes: paidRecord.notes ?? null,
                createdAt: paidRecord.paymentDate,
                employee,
              } as SalaryPaymentWithEmployee;
              const uri = await generatePaySlipPDF(fullRecord);
              await sharePDF(
                uri,
                `Salary_Payslip_${employee.name.replace(/\s+/g, '_')}_${periodLabel.replace(/\s+/g, '_')}.pdf`,
              );
            }}
          />
        )}
      </Screen>
    );
  }

  return (
    <Screen>
      <PageHeader 
        title={t('salary.payStaffSalary')} 
        showBack
        onBack={() => router.back()}
        className="px-4 pb-3 border-b border-border"
      />

      <ScrollView className="flex-1" contentContainerClassName="px-4 py-4" keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive">
        {/* Employee Summary Card */}
        <Card className="p-4 rounded-card bg-card border border-border mb-4 shadow-sm">
          <Text className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
            {t('salary.compensationSummary')}
          </Text>
          <View className="flex-row items-center justify-between">
            <View>
              <Text className="text-lg font-extrabold text-foreground">{employee.name}</Text>
              <Text className="text-xs text-muted-foreground mt-0.5">
                {t('salary.basePay')}: {formatMoney(employee.baseSalary, symbol)}
              </Text>
            </View>
            <Badge variant="secondary">
              <Text className="text-xs font-semibold capitalize text-muted-foreground">
                {formatSalaryTypeBadgeText(employee.salaryType, t)}
              </Text>
            </Badge>
          </View>
        </Card>

        {/* Period & Adjustments Card */}
        <Card className="p-4 rounded-card bg-card border border-border mb-4 shadow-sm">
          <Text className="text-sm font-semibold text-foreground mb-3">
            {t('salary.paymentPeriodAndAdjustments')}
          </Text>

          <View className="mb-4">
            <Text className="text-xs font-semibold text-muted-foreground mb-1.5">
              {t('salary.payPeriodMonthLabel')}
            </Text>
            <Input
              value={periodLabel}
              onChangeText={setPeriodLabel}
              placeholder={t('salary.periodPlaceholder')}
              className="rounded-xl border border-border px-3.5 py-2.5 text-sm"
            />
          </View>

          <View className="flex-row gap-3 mb-2">
            <View className="flex-1">
              <View className="flex-row items-center gap-1 mb-1.5">
                <Icon as={Plus} size={14} className="text-primary" />
                <Text className="text-xs font-semibold text-muted-foreground">{t('salary.bonusesAllowances')}</Text>
              </View>
              <Input
                value={bonuses}
                onChangeText={setBonuses}
                keyboardType="decimal-pad"
                placeholder="0.00"
                className="rounded-xl border border-border px-3.5 py-2.5 text-sm"
              />
            </View>

            <View className="flex-1">
              <View className="flex-row items-center gap-1 mb-1.5">
                <Icon as={Minus} size={14} className="text-destructive" />
                <Text className="text-xs font-semibold text-muted-foreground">{t('salary.deductionsAdvances')}</Text>
              </View>
              <Input
                value={deductions}
                onChangeText={setDeductions}
                keyboardType="decimal-pad"
                placeholder="0.00"
                className="rounded-xl border border-border px-3.5 py-2.5 text-sm"
              />
            </View>
          </View>
        </Card>

        {/* Payment Method & Notes */}
        <Card className="p-4 rounded-card bg-card border border-border mb-4 shadow-sm">
          <Text className="text-sm font-semibold text-foreground mb-3">
            {t('salary.paymentMethodAndNotes')}
          </Text>

          <View className="mb-4">
            <Text className="text-xs font-semibold text-muted-foreground mb-2">
              {t('salary.selectPayoutAccount')}
            </Text>
            <View className="flex-row gap-2">
              {PAYMENT_METHODS.map((m) => (
                <Pressable
                  key={m}
                  onPress={() => setPaymentMethod(m)}
                  className={
                    paymentMethod === m
                      ? 'flex-1 items-center rounded-xl border border-primary bg-primary/10 py-2.5 px-2 active:opacity-90'
                      : 'flex-1 items-center rounded-xl border border-border bg-muted py-2.5 px-2 active:opacity-90'
                  }
                >
                  <Text
                    className={
                      paymentMethod === m
                        ? 'text-xs font-bold text-primary capitalize'
                        : 'text-xs font-semibold text-muted-foreground capitalize'
                    }
                  >
                    {m === 'cash' ? t('sales.cash') : m === 'bank' ? t('salary.bankTransfer') : t('salary.cheque')}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View>
            <View className="flex-row items-center gap-1.5 mb-1.5">
              <Icon as={FileText} size={14} className="text-muted-foreground" />
              <Text className="text-xs font-semibold text-muted-foreground">{t('common.notes')}</Text>
            </View>
            <Input
              value={notes}
              onChangeText={setNotes}
              placeholder={t('salary.payoutNotesPlaceholder')}
              className="rounded-xl border border-border px-3.5 py-2.5 text-sm"
            />
          </View>
        </Card>

        {/* Net Calculation Summary */}
        <Card className="p-4 rounded-card bg-card border border-border mb-6 shadow-sm">
          <View className="flex-row items-center justify-between">
            <View>
              <Text className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {t('salary.netSalaryAmount')}
              </Text>
              <Text className="text-xs text-muted-foreground mt-0.5">
                {formatMoney(base, symbol)} + {formatMoney(bon, symbol)} - {formatMoney(ded, symbol)}
              </Text>
            </View>
            <Text className="text-2xl font-black text-primary">
              {formatMoney(netSalary, symbol)}
            </Text>
          </View>
        </Card>

        {/* Submit Button */}
        <Button
          onPress={handlePay}
          loading={paySalary.isPending}
          className="rounded-2xl h-14 bg-primary active:opacity-90 shadow-sm"
        >
          <View className="flex-row items-center justify-center gap-2">
            <Icon as={Wallet} size={18} className="text-primary-foreground" />
            <Text className="font-bold text-primary-foreground text-base">{t('salary.disbursePayment')}</Text>
          </View>
        </Button>
      </ScrollView>
    </Screen>
  );
}
