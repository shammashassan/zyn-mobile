import * as React from 'react';
import { useState } from 'react';
import { View, Pressable, ScrollView, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import {
  FileText,
  BarChart3,
  TrendingUp,
  TrendingDown,
  Package,
  Receipt,
  UserCog,
  DollarSign,
  Tag,
  Share2,
  Users,
  ShoppingBag,
  Percent,
  Eye,
  AlertCircle,
} from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { PeriodPicker, usePeriodPicker } from '@/components/shared/period-picker';
import { PageHeader } from '@/components/shared/page-header';
import { StatCard, StatGroup } from '@/components/shared/stat-card';
import { PdfActionButtons } from '@/components/shared/pdf-action-buttons';
import {
  useSalesSummaryReport,
  useProfitLossReport,
  useInventoryReport,
  useExpenseReport,
  usePayrollReport,
} from '@/hooks/useReports';
import { useSettings } from '@/hooks/useSettings';
import { useTranslation } from '@/lib/i18n';
import { formatMoney } from '@/lib/currency';
import { cn } from '@/lib/utils';
import * as pdfService from '@/services/pdf.service';
import {
  formatProfitStatusText,
  calculateGrossMarginPercent,
} from '@/components/reports/report-summary';

type ReportKey = 'sales' | 'pnl' | 'inventory' | 'expenses' | 'payroll';

export default function ReportsScreen() {
  const { t } = useTranslation();
  const { report } = useLocalSearchParams<{ report?: ReportKey }>();
  const [activeReport, setActiveReport] = useState<ReportKey>((report as ReportKey) || 'sales');
  const { period, setPeriod, from, to } = usePeriodPicker('month');

  const REPORTS: { key: ReportKey; label: string; icon: typeof BarChart3 }[] = [
    { key: 'sales', label: t('reports.salesSummary'), icon: BarChart3 },
    { key: 'pnl', label: t('reports.profitLoss'), icon: TrendingUp },
    { key: 'inventory', label: t('reports.inventoryValuation'), icon: Package },
    { key: 'expenses', label: t('reports.expenseBreakdown'), icon: Receipt },
    { key: 'payroll', label: t('reports.payrollSummary'), icon: UserCog },
  ];

  return (
    <Screen>
      <PageHeader
        title={t('reports.reportsAndInsights')}
        subtitle={t('reports.financialAnalytics')}
        showBack
        onBack={() => router.navigate('/(tabs)/more')}
      />

      <ScrollView className="flex-1" contentContainerClassName="pb-10" showsVerticalScrollIndicator={false}>
        {/* Report Type Tabs */}
        <View className="px-4 mb-4">
          <Text className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground mb-2">
            {t('reports.statementType')}
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View className="flex-row items-center gap-2">
              {REPORTS.map((r) => {
                const isSelected = activeReport === r.key;
                return (
                  <Pressable
                    key={r.key}
                    onPress={() => setActiveReport(r.key)}
                    className={cn('flex-row items-center gap-1.5 px-3.5 h-9 rounded-xl active:scale-95', isSelected ? 'bg-primary' : 'border border-border bg-card')}
                  >
                    <Icon as={r.icon} size={13} className={isSelected ? 'text-primary-foreground' : 'text-muted-foreground'} />
                    <Text className={cn('text-xs font-bold', isSelected ? 'text-primary-foreground' : 'text-muted-foreground')}>
                      {r.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        </View>

        {/* Period Selector */}
        <View className="px-4 mb-5">
          <Text className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground mb-2">
            {t('reports.timePeriod')}
          </Text>
          <PeriodPicker period={period} onChange={setPeriod} />
        </View>

        {activeReport === 'sales' && <SalesSummaryPreview from={from} to={to} />}
        {activeReport === 'pnl' && <ProfitLossPreview from={from} to={to} />}
        {activeReport === 'inventory' && <InventoryPreview />}
        {activeReport === 'expenses' && <ExpensePreview from={from} to={to} />}
        {activeReport === 'payroll' && <PayrollPreview from={from} to={to} />}
      </ScrollView>
    </Screen>
  );
}

/* ─── Shared helpers ───────────────────────────────────────────────── */

function SectionTitle({ children }: { children: string }) {
  return (
    <Text className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground mb-2 px-4">
      {children}
    </Text>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row items-center justify-between py-2.5 border-b border-border">
      <Text className="text-xs font-medium text-muted-foreground">{label}</Text>
      <Text className="text-sm font-semibold text-foreground">{value}</Text>
    </View>
  );
}

function LoadingCard() {
  const { t } = useTranslation();
  return (
    <View className="mx-4 rounded-3xl border border-border bg-card p-10 items-center justify-center">
      <ActivityIndicator size="large" className="text-primary" />
      <Text className="text-sm font-semibold text-muted-foreground mt-3">
        {t('reports.calculatingFinancials')}
      </Text>
    </View>
  );
}

/* ─── Sales Summary ─────────────────────────────────────────────────── */

function SalesSummaryPreview({ from, to }: { from: number; to: number }) {
  const { t } = useTranslation();
  const { data, isLoading } = useSalesSummaryReport(from, to);
  const { data: settings } = useSettings();
  const symbol = settings?.currency_symbol ?? '₹';

  if (isLoading || !data) return <LoadingCard />;

  return (
    <>
      <SectionTitle>{t('reports.keyMetrics')}</SectionTitle>
      <StatGroup className="mb-4">
        <StatCard label={t('reports.grossRevenue')} value={formatMoney(data.revenue, symbol)} icon={DollarSign} tone="primary" />
        <StatCard label={t('reports.totalOrders')} value={`${data.saleCount}`} icon={ShoppingBag} tone="success" />
        <StatCard label={t('reports.discountsGiven')} value={formatMoney(data.discounts, symbol)} icon={Tag} tone="warning" />
        <StatCard label={t('reports.taxCollected')} value={formatMoney(data.tax, symbol)} icon={Percent} tone="neutral" />
      </StatGroup>

      {data.byPaymentMethod.length > 0 && (
        <>
          <SectionTitle>{t('reports.byPaymentMethod')}</SectionTitle>
          <Card className="mx-4 mb-4 rounded-3xl p-4 border border-border bg-card shadow-sm">
            {data.byPaymentMethod.map((p) => {
              const methodLabel =
                p.method === 'cash'
                  ? t('sales.cash')
                  : p.method === 'card'
                    ? t('sales.card')
                    : p.method === 'transfer'
                      ? t('purchases.transfer')
                      : p.method === 'credit'
                        ? t('sales.credit')
                        : p.method.charAt(0).toUpperCase() + p.method.slice(1);
              return (
                <DetailRow
                  key={p.method}
                  label={`${methodLabel} · ${t('sales.salesCount', { count: p.count })}`}
                  value={formatMoney(p.total, symbol)}
                />
              );
            })}
            <PdfActionButtons onGenerate={() => pdfService.generateSalesSummaryPDF(data)} />
          </Card>
        </>
      )}
    </>
  );
}

/* ─── Profit & Loss ─────────────────────────────────────────────────── */

function ProfitLossPreview({ from, to }: { from: number; to: number }) {
  const { t } = useTranslation();
  const { data, isLoading } = useProfitLossReport(from, to);
  const { data: settings } = useSettings();
  const symbol = settings?.currency_symbol ?? '₹';

  if (isLoading || !data) return <LoadingCard />;

  const isProfitable = data.netProfit >= 0;
  const marginPercent = calculateGrossMarginPercent(data.revenue, data.cogs);

  return (
    <>
      <SectionTitle>{t('reports.keyMetrics')}</SectionTitle>
      <StatGroup className="mb-4">
        <StatCard label={t('reports.netProfit')} value={formatMoney(data.netProfit, symbol)} icon={isProfitable ? TrendingUp : TrendingDown} tone={isProfitable ? 'success' : 'danger'} />
        <StatCard label={t('reports.grossMargin')} value={`${marginPercent}%`} icon={Percent} tone="neutral" />
        <StatCard label={t('reports.revenue')} value={formatMoney(data.revenue, symbol)} icon={DollarSign} tone="primary" />
        <StatCard label={t('more.expenses')} value={formatMoney(data.totalExpenses, symbol)} icon={Receipt} tone="warning" />
      </StatGroup>

      <SectionTitle>{t('reports.fullStatement')}</SectionTitle>
      <Card className="mx-4 mb-4 rounded-3xl p-4 border border-border bg-card shadow-sm">
        <DetailRow label={t('reports.totalRevenue')} value={formatMoney(data.revenue, symbol)} />
        <DetailRow label={t('reports.cogs')} value={formatMoney(data.cogs, symbol)} />
        <DetailRow label={t('reports.grossProfit')} value={formatMoney(data.grossProfit, symbol)} />
        <DetailRow label={t('reports.grossMargin')} value={`${marginPercent}%`} />
        <DetailRow label={t('reports.operatingExpenses')} value={formatMoney(data.totalExpenses, symbol)} />
        <DetailRow label={t('reports.netProfitLoss')} value={formatMoney(data.netProfit, symbol)} />
        <PdfActionButtons onGenerate={() => pdfService.generateProfitLossPDF(data)} />
      </Card>
    </>
  );
}

/* ─── Inventory ─────────────────────────────────────────────────────── */

function InventoryPreview() {
  const { t } = useTranslation();
  const { data, isLoading } = useInventoryReport();
  const { data: settings } = useSettings();
  const symbol = settings?.currency_symbol ?? '₹';

  if (isLoading || !data) return <LoadingCard />;

  return (
    <>
      <SectionTitle>{t('reports.keyMetrics')}</SectionTitle>
      <StatGroup className="mb-4">
        <StatCard label={t('reports.totalRetailValue')} value={formatMoney(data.totalStockValueAtSelling, symbol)} icon={TrendingUp} tone="primary" />
        <StatCard label={t('reports.costValue')} value={formatMoney(data.totalStockValueAtCost, symbol)} icon={DollarSign} tone="neutral" />
        <StatCard label={t('reports.activeSkus')} value={`${data.totalProducts}`} icon={Package} tone="success" />
        <StatCard label={t('products.lowStock')} value={`${data.lowStockCount}`} icon={AlertCircle} tone="warning" />
      </StatGroup>

      <SectionTitle>{t('reports.valuationDetail')}</SectionTitle>
      <Card className="mx-4 mb-4 rounded-3xl p-4 border border-border bg-card shadow-sm">
        <DetailRow label={t('reports.stockAtCostPrice')} value={formatMoney(data.totalStockValueAtCost, symbol)} />
        <DetailRow label={t('reports.stockAtRetailPrice')} value={formatMoney(data.totalStockValueAtSelling, symbol)} />
        <DetailRow label={t('reports.activeProducts')} value={t('reports.countSkus', { count: data.totalProducts })} />
        <DetailRow label={t('reports.lowStockItems')} value={t('reports.countSkus', { count: data.lowStockCount })} />
        <PdfActionButtons onGenerate={() => pdfService.generateInventoryReportPDF(data)} />
      </Card>
    </>
  );
}

/* ─── Expenses ──────────────────────────────────────────────────────── */

function ExpensePreview({ from, to }: { from: number; to: number }) {
  const { t } = useTranslation();
  const { data, isLoading } = useExpenseReport(from, to);
  const { data: settings } = useSettings();
  const symbol = settings?.currency_symbol ?? '₹';

  if (isLoading || !data) return <LoadingCard />;

  return (
    <>
      <SectionTitle>{t('reports.keyMetrics')}</SectionTitle>
      <StatGroup className="mb-4">
        <StatCard label={t('expenses.totalOutflow')} value={formatMoney(data.total, symbol)} icon={TrendingDown} tone="danger" />
        <StatCard label={t('reports.categories')} value={`${data.byCategory.length}`} icon={Tag} tone="neutral" />
      </StatGroup>

      {data.byCategory.length > 0 && (
        <>
          <SectionTitle>{t('reports.byCategory')}</SectionTitle>
          <Card className="mx-4 mb-4 rounded-3xl p-4 border border-border bg-card shadow-sm">
            {data.byCategory.map((c) => (
              <DetailRow key={c.name} label={c.name} value={formatMoney(c.total, symbol)} />
            ))}
            <PdfActionButtons onGenerate={() => pdfService.generateExpenseReportPDF(data)} />
          </Card>
        </>
      )}
    </>
  );
}

/* ─── Payroll ───────────────────────────────────────────────────────── */

function PayrollPreview({ from, to }: { from: number; to: number }) {
  const { t } = useTranslation();
  const { data, isLoading } = usePayrollReport(from, to);
  const { data: settings } = useSettings();
  const symbol = settings?.currency_symbol ?? '₹';

  if (isLoading || !data) return <LoadingCard />;

  return (
    <>
      <SectionTitle>{t('reports.keyMetrics')}</SectionTitle>
      <StatGroup className="mb-4">
        <StatCard label={t('reports.totalPaid')} value={formatMoney(data.totalPaid, symbol)} icon={DollarSign} tone="primary" />
        <StatCard label={t('reports.employees')} value={`${data.byEmployee.length}`} icon={Users} tone="neutral" />
      </StatGroup>

      {data.byEmployee.length > 0 && (
        <>
          <SectionTitle>{t('reports.byEmployee')}</SectionTitle>
          <Card className="mx-4 mb-4 rounded-3xl p-4 border border-border bg-card shadow-sm">
            {data.byEmployee.map((e) => (
              <DetailRow
                key={e.name}
                label={`${e.name} · ${t('reports.payoutCount', { count: e.paymentCount })}`}
                value={formatMoney(e.total, symbol)}
              />
            ))}
            <PdfActionButtons onGenerate={() => pdfService.generatePayrollReportPDF(data)} />
          </Card>
        </>
      )}
    </>
  );
}
