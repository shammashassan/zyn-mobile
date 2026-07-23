import * as React from 'react';
import { useState } from 'react';
import { View, Pressable, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { useColorScheme } from 'nativewind';
import { ChevronLeft, ChevronRight, FileText, BarChart3, TrendingUp, Package, Receipt, UserCog } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PeriodPicker, usePeriodPicker } from '@/components/shared/period-picker';
import {
  useSalesSummaryReport,
  useProfitLossReport,
  useInventoryReport,
  useExpenseReport,
  usePayrollReport,
} from '@/hooks/useReports';
import { useSettings } from '@/hooks/useSettings';
import { formatMoney } from '@/lib/currency';
import * as pdfService from '@/services/pdf.service';

type ReportKey = 'sales' | 'pnl' | 'inventory' | 'expenses' | 'payroll';

const REPORTS: { key: ReportKey; label: string; icon: typeof BarChart3 }[] = [
  { key: 'sales', label: 'Sales Summary', icon: BarChart3 },
  { key: 'pnl', label: 'Profit & Loss', icon: TrendingUp },
  { key: 'inventory', label: 'Inventory', icon: Package },
  { key: 'expenses', label: 'Expenses', icon: Receipt },
  { key: 'payroll', label: 'Payroll', icon: UserCog },
];

export default function ReportsScreen() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const [selected, setSelected] = useState<ReportKey | null>(null);
  const { period, setPeriod, from, to } = usePeriodPicker('month');

  return (
    <Screen>
      <View className="flex-row items-center px-4 pt-2 pb-2">
        <Pressable
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace('/more');
            }
          }}
          className="p-2 -ml-2"
        >
          <ChevronLeft size={22} color={isDark ? '#f8fafc' : '#0f172a'} />
        </Pressable>
        <Text className="text-lg font-semibold ml-1">Reports</Text>
      </View>

      <ScrollView className="flex-1 px-4" contentContainerClassName="pb-8">
        <Text className="text-sm font-medium mb-2 text-neutral-700">Period</Text>
        <View className="mb-4">
          <PeriodPicker period={period} onChange={setPeriod} />
        </View>

        {!selected ? (
          <View className="gap-2.5">
            {REPORTS.map((r) => (
              <Pressable key={r.key} onPress={() => setSelected(r.key)}>
                <Card className="flex-row items-center gap-3.5 p-4 active:scale-[0.99] transition-all">
                  <View className="h-11 w-11 items-center justify-center rounded-xl bg-blue-500/10">
                    <r.icon size={20} color={isDark ? '#60a5fa' : '#2563eb'} />
                  </View>
                  <Text className="flex-1 font-semibold text-neutral-900 dark:text-neutral-50">{r.label}</Text>
                  <ChevronRight size={18} color="#94a3b8" />
                </Card>
              </Pressable>
            ))}
          </View>
        ) : (
          <>
            <Pressable onPress={() => setSelected(null)} className="mb-4 flex-row items-center gap-1">
              <Text className="text-primary dark:text-blue-400 font-semibold">← Back to Reports</Text>
            </Pressable>
            {selected === 'sales' && <SalesSummaryPreview from={from} to={to} />}
            {selected === 'pnl' && <ProfitLossPreview from={from} to={to} />}
            {selected === 'inventory' && <InventoryPreview />}
            {selected === 'expenses' && <ExpensePreview from={from} to={to} />}
            {selected === 'payroll' && <PayrollPreview from={from} to={to} />}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

function ReportRow({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <View className="flex-row justify-between py-1.5">
      <Text className={bold ? 'font-semibold' : 'text-neutral-500'}>{label}</Text>
      <Text className={bold ? 'font-bold' : 'font-medium'}>{value}</Text>
    </View>
  );
}

function GeneratePdfButton({ onPress }: { onPress: () => Promise<string> }) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const [loading, setLoading] = useState(false);
  return (
    <Button
      variant="outline"
      className="mt-2"
      loading={loading}
      onPress={async () => {
        setLoading(true);
        try {
          const uri = await onPress();
          await pdfService.sharePDF(uri, 'Report');
        } finally {
          setLoading(false);
        }
      }}
    >
      <View className="flex-row items-center gap-2">
        <FileText size={16} color={isDark ? '#f8fafc' : '#0f172a'} />
        <Text>Generate PDF</Text>
      </View>
    </Button>
  );
}

function SalesSummaryPreview({ from, to }: { from: number; to: number }) {
  const { data } = useSalesSummaryReport(from, to);
  const { data: settings } = useSettings();
  const symbol = settings?.currency_symbol ?? '₹';
  if (!data) return <Text className="text-neutral-500">Loading…</Text>;
  return (
    <Card>
      <ReportRow label="Total Sales" value={String(data.saleCount)} />
      <ReportRow label="Revenue" value={formatMoney(data.revenue, symbol)} bold />
      <ReportRow label="Discounts" value={formatMoney(data.discounts, symbol)} />
      <ReportRow label="Tax Collected" value={formatMoney(data.tax, symbol)} />
      {data.byPaymentMethod.length > 0 && (
        <>
          <Text className="font-semibold mt-3 mb-1">By Payment Method</Text>
          {data.byPaymentMethod.map((p) => (
            <ReportRow key={p.method} label={`${p.method} (${p.count})`} value={formatMoney(p.total, symbol)} />
          ))}
        </>
      )}
      <GeneratePdfButton onPress={() => pdfService.generateSalesSummaryPDF(data)} />
    </Card>
  );
}

function ProfitLossPreview({ from, to }: { from: number; to: number }) {
  const { data } = useProfitLossReport(from, to);
  const { data: settings } = useSettings();
  const symbol = settings?.currency_symbol ?? '₹';
  if (!data) return <Text className="text-neutral-500">Loading…</Text>;
  return (
    <Card>
      <ReportRow label="Revenue" value={formatMoney(data.revenue, symbol)} />
      <ReportRow label="Cost of Goods Sold" value={`-${formatMoney(data.cogs, symbol)}`} />
      <ReportRow label="Gross Profit" value={formatMoney(data.grossProfit, symbol)} bold />
      <ReportRow label="Expenses" value={`-${formatMoney(data.totalExpenses, symbol)}`} />
      <ReportRow label="Net Profit" value={formatMoney(data.netProfit, symbol)} bold />
      <GeneratePdfButton onPress={() => pdfService.generateProfitLossPDF(data)} />
    </Card>
  );
}

function InventoryPreview() {
  const { data } = useInventoryReport();
  const { data: settings } = useSettings();
  const symbol = settings?.currency_symbol ?? '₹';
  if (!data) return <Text className="text-neutral-500">Loading…</Text>;
  return (
    <Card>
      <ReportRow label="Active Products" value={String(data.totalProducts)} />
      <ReportRow label="Stock Value (cost)" value={formatMoney(data.totalStockValueAtCost, symbol)} />
      <ReportRow label="Stock Value (selling)" value={formatMoney(data.totalStockValueAtSelling, symbol)} bold />
      <ReportRow label="Low Stock Items" value={String(data.lowStockCount)} />
      <GeneratePdfButton onPress={() => pdfService.generateInventoryReportPDF(data)} />
    </Card>
  );
}

function ExpensePreview({ from, to }: { from: number; to: number }) {
  const { data } = useExpenseReport(from, to);
  const { data: settings } = useSettings();
  const symbol = settings?.currency_symbol ?? '₹';
  if (!data) return <Text className="text-neutral-500">Loading…</Text>;
  return (
    <Card>
      <ReportRow label="Total Expenses" value={formatMoney(data.total, symbol)} bold />
      {data.byCategory.length > 0 && (
        <>
          <Text className="font-semibold mt-3 mb-1">By Category</Text>
          {data.byCategory.map((c) => (
            <ReportRow key={c.name} label={c.name} value={formatMoney(c.total, symbol)} />
          ))}
        </>
      )}
      <GeneratePdfButton onPress={() => pdfService.generateExpenseReportPDF(data)} />
    </Card>
  );
}

function PayrollPreview({ from, to }: { from: number; to: number }) {
  const { data } = usePayrollReport(from, to);
  const { data: settings } = useSettings();
  const symbol = settings?.currency_symbol ?? '₹';
  if (!data) return <Text className="text-neutral-500">Loading…</Text>;
  return (
    <Card>
      <ReportRow label="Total Paid" value={formatMoney(data.totalPaid, symbol)} bold />
      {data.byEmployee.length > 0 && (
        <>
          <Text className="font-semibold mt-3 mb-1">By Employee</Text>
          {data.byEmployee.map((e) => (
            <ReportRow key={e.name} label={`${e.name} (${e.paymentCount})`} value={formatMoney(e.total, symbol)} />
          ))}
        </>
      )}
      <GeneratePdfButton onPress={() => pdfService.generatePayrollReportPDF(data)} />
    </Card>
  );
}
