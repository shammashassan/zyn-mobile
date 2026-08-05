// `t` is now passed directly to ensure reactivity
export type DashboardHealth = {
  action: 'review-stock' | null;
  label: string;
  detail: string;
  tone: 'success' | 'warning' | 'neutral';
};

export function getDashboardHealth({
  grossMarginPct,
  lowStockCount,
  outOfStockCount,
  t,
}: {
  grossMarginPct: number;
  lowStockCount: number;
  outOfStockCount: number;
  todayExpenses: number;
  todaySales: number;
  t: (key: any, params?: any) => string;
}): DashboardHealth {
  if (outOfStockCount > 0) {
    return {
      action: 'review-stock',
      label: t('dashboard.outOfStockAlert'),
      detail:
        outOfStockCount === 1
          ? t('dashboard.outOfStockDetailOne', { count: outOfStockCount })
          : t('dashboard.outOfStockDetailOther', { count: outOfStockCount }),
      tone: 'warning',
    };
  }

  if (lowStockCount > 0) {
    return {
      action: 'review-stock',
      label: t('dashboard.restockAttention'),
      detail:
        lowStockCount === 1
          ? t('dashboard.lowStockDetailOne', { count: lowStockCount })
          : t('dashboard.lowStockDetailOther', { count: lowStockCount }),
      tone: 'warning',
    };
  }

  if (grossMarginPct > 0) {
    return {
      action: null,
      label: t('dashboard.healthyTradingDay'),
      detail: t('dashboard.healthyTradingDetail', { rate: Math.round(grossMarginPct) }),
      tone: 'success',
    };
  }

  return {
    action: null,
    label: t('dashboard.readyForToday'),
    detail: t('dashboard.readyForTodayDetail'),
    tone: 'neutral',
  };
}
