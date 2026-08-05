import * as React from 'react';
import { View, Pressable, ScrollView } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { ChevronLeft, FileText, Download } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { PeriodPicker, usePeriodPicker } from '@/components/shared/period-picker';
import { useCustomerStatement } from '@/hooks/useStatements';
import { useSettings } from '@/hooks/useSettings';
import { useTranslation } from '@/lib/i18n';
import { PageHeader } from '@/components/shared/page-header';
import { PdfActionButtons } from '@/components/shared/pdf-action-buttons';
import { formatMoney } from '@/lib/currency';
import { format } from 'date-fns';
import * as pdfService from '@/services/pdf.service';

export default function CustomerStatement() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { period, setPeriod, from, to } = usePeriodPicker('month');
  const { data: statement, isLoading } = useCustomerStatement(id, from, to);
  const { data: settings } = useSettings();
  const symbol = settings?.currency_symbol ?? '₹';

  return (
    <Screen>
      <PageHeader 
        title={t('customers.statement')} 
        showBack
      />
      <ScrollView contentContainerClassName="px-4 pt-2 pb-8">

      {/* Period Picker */}
      <View className="my-4">
        <PeriodPicker period={period} onChange={setPeriod} />
      </View>

      {isLoading || !statement ? (
        <Text className="text-xs font-medium text-muted-foreground text-center my-10">
          {t('customers.loadingStatement')}
        </Text>
      ) : (
        <>
          {/* Statement Header Summary */}
          <View className="mb-4 rounded-3xl border border-border bg-card p-4 shadow-sm">
            <View className="flex-row items-center gap-2 mb-1">
              <Icon as={FileText} size={18} className="text-primary" />
              <Text className="text-lg font-extrabold text-foreground">{statement.partyName}</Text>
            </View>
            <Text className="text-xs font-medium text-muted-foreground">
              {t('customers.periodRange', {
                from: format(statement.periodFrom, 'dd MMM yyyy'),
                to: format(statement.periodTo, 'dd MMM yyyy'),
              })}
            </Text>
          </View>

          {/* Statement Table Card */}
          <Card className="mb-4 rounded-3xl p-4 border border-border bg-card">
            <View className="flex-row justify-between py-2 border-b border-border mb-2">
              <Text className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex-[1.2] pr-1">{t('customers.dateRef')}</Text>
              <Text className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex-1 text-right pr-1" numberOfLines={2}>{t('customers.debit')}</Text>
              <Text className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex-1 text-right pr-1" numberOfLines={2}>{t('customers.creditCol')}</Text>
              <Text className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex-[1.2] text-right" numberOfLines={2}>{t('customers.balanceCol')}</Text>
            </View>

            {/* Opening Balance Row */}
            <View className="flex-row justify-between py-2 border-b border-border">
              <Text className="flex-[1.2] text-xs font-bold text-foreground" numberOfLines={2}>{t('customers.openingBalance')}</Text>
              <Text className="flex-1" />
              <Text className="flex-1" />
              <Text className="flex-[1.2] text-right text-xs font-bold text-foreground">
                {formatMoney(Math.abs(statement.openingBalance), symbol)}
              </Text>
            </View>

            {/* Ledger Rows */}
            {statement.rows.map((r, idx) => (
              <View key={idx} className="flex-row justify-between py-2 border-b border-border">
                <View className="flex-[1.2] pr-1">
                  <Text className="text-xs font-semibold text-foreground">{r.ref}</Text>
                  <Text className="text-[10px] font-medium text-muted-foreground">{format(r.date, 'dd MMM yyyy')}</Text>
                </View>
                <Text className="flex-1 text-right text-xs font-medium text-foreground pr-1">
                  {r.debit > 0 ? formatMoney(r.debit, symbol) : '—'}
                </Text>
                <Text className="flex-1 text-right text-xs font-medium text-primary pr-1">
                  {r.credit > 0 ? formatMoney(r.credit, symbol) : '—'}
                </Text>
                <Text className="flex-[1.2] text-right text-xs font-extrabold text-foreground">
                  {formatMoney(Math.abs(r.balance), symbol)}
                </Text>
              </View>
            ))}

            {statement.rows.length === 0 && (
              <Text className="text-xs text-muted-foreground text-center py-6">{t('customers.noActivityInPeriod')}</Text>
            )}
          </Card>

          {/* Closing Balance Card */}
          <Card className="mb-6 rounded-3xl p-4 border border-border bg-card">
            <View className="flex-row items-center justify-between flex-wrap gap-x-2 gap-y-1">
              <Text className="font-bold text-xs uppercase tracking-wider text-muted-foreground flex-1">{t('customers.closingBalance')}</Text>
              <Text className="font-extrabold text-xl text-foreground text-right flex-shrink">
                {formatMoney(Math.abs(statement.closingBalance), symbol)}{' '}
                <Text className="text-xs font-bold text-primary">
                  {statement.closingBalance >= 0 ? t('customers.dr') : t('customers.cr')}
                </Text>
              </Text>
            </View>
          </Card>

          <PdfActionButtons 
            onGenerate={() => pdfService.generateCustomerStatementPDF(statement)}
            shareDialogTitle={t('customers.statementForParty', { name: statement.partyName })}
          />
        </>
      )}
      </ScrollView>
    </Screen>
  );
}
