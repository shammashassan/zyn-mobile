import * as React from 'react';
import { View, Pressable } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useColorScheme } from 'nativewind';
import { ChevronLeft, FileText } from 'lucide-react-native';
import { ScrollScreen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PeriodPicker, usePeriodPicker } from '@/components/shared/period-picker';
import { useSupplierStatement } from '@/hooks/useStatements';
import { useSettings } from '@/hooks/useSettings';
import { formatMoney } from '@/lib/currency';
import { format } from 'date-fns';
import * as pdfService from '@/services/pdf.service';

export default function SupplierStatement() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { id } = useLocalSearchParams<{ id: string }>();
  const { period, setPeriod, from, to } = usePeriodPicker('month');
  const { data: statement, isLoading } = useSupplierStatement(id, from, to);
  const { data: settings } = useSettings();
  const symbol = settings?.currency_symbol ?? '₹';
  const [generating, setGenerating] = React.useState(false);

  async function exportPdf() {
    if (!statement) return;
    setGenerating(true);
    try {
      const uri = await pdfService.generateSupplierStatementPDF(statement);
      await pdfService.sharePDF(uri, `Supplier Statement — ${statement.partyName}`);
    } finally {
      setGenerating(false);
    }
  }

  return (
    <ScrollScreen>
      <View className="flex-row items-center pt-2 pb-4">
        <Pressable onPress={() => router.back()} className="p-2 -ml-2">
          <ChevronLeft size={22} color={isDark ? '#f8fafc' : '#0f172a'} />
        </Pressable>
        <Text className="text-lg font-semibold ml-1">Supplier Statement</Text>
      </View>

      <View className="mb-4">
        <PeriodPicker period={period} onChange={setPeriod} />
      </View>

      {isLoading || !statement ? (
        <Text className="text-neutral-500 text-center mt-10">Loading…</Text>
      ) : (
        <>
          <Text className="text-xl font-bold mb-1">{statement.partyName}</Text>
          <Text className="text-neutral-500 mb-4">
            {format(statement.periodFrom, 'dd MMM yyyy')} – {format(statement.periodTo, 'dd MMM yyyy')}
          </Text>

          <Card className="mb-4">
            <View className="flex-row justify-between py-1.5 border-b border-border dark:border-border-dark pb-2 mb-1">
              <Text className="text-xs text-neutral-500 flex-1">Date / Ref</Text>
              <Text className="text-xs text-neutral-500 w-16 text-right">Debit</Text>
              <Text className="text-xs text-neutral-500 w-16 text-right">Credit</Text>
              <Text className="text-xs text-neutral-500 w-20 text-right">Balance</Text>
            </View>
            <View className="flex-row justify-between py-1.5">
              <Text className="flex-1 text-xs text-neutral-500">Opening</Text>
              <Text className="w-16" />
              <Text className="w-16" />
              <Text className="w-20 text-right text-xs">{formatMoney(Math.abs(statement.openingBalance), symbol)}</Text>
            </View>
            {statement.rows.map((r, idx) => (
              <View key={idx} className="flex-row justify-between py-1.5">
                <View className="flex-1">
                  <Text className="text-xs">{r.ref}</Text>
                  <Text className="text-xs text-neutral-500">{format(r.date, 'dd MMM')}</Text>
                </View>
                <Text className="w-16 text-right text-xs">{r.debit > 0 ? formatMoney(r.debit, symbol) : ''}</Text>
                <Text className="w-16 text-right text-xs">{r.credit > 0 ? formatMoney(r.credit, symbol) : ''}</Text>
                <Text className="w-20 text-right text-xs font-medium">{formatMoney(Math.abs(r.balance), symbol)}</Text>
              </View>
            ))}
            {statement.rows.length === 0 && (
              <Text className="text-neutral-500 text-center py-4">No activity this period</Text>
            )}
          </Card>

          <Card className="mb-6">
            <View className="flex-row justify-between">
              <Text className="font-semibold text-base">Closing Balance</Text>
              <Text className="font-bold text-lg">
                {formatMoney(Math.abs(statement.closingBalance), symbol)}{' '}
                {statement.closingBalance >= 0 ? 'we owe' : 'credit'}
              </Text>
            </View>
          </Card>

          <Button variant="outline" className="mb-8" onPress={exportPdf} loading={generating}>
            <View className="flex-row items-center gap-2">
              <FileText size={16} color={isDark ? '#f8fafc' : '#0f172a'} />
              <Text>Generate PDF</Text>
            </View>
          </Button>
        </>
      )}
    </ScrollScreen>
  );
}
