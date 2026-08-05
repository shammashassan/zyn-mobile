export function calculateNetProfit(revenue: number, cogs: number, expenses: number): number {
  return revenue - cogs - expenses;
}

export function formatProfitStatusText(netProfit: number): string {
  if (netProfit > 0) return 'Net Profit';
  if (netProfit < 0) return 'Net Loss';
  return 'Break Even';
}

export function calculateGrossMarginPercent(revenue: number, cogs: number): number {
  if (revenue <= 0) return 0;
  const grossProfit = revenue - cogs;
  return Math.round((grossProfit / revenue) * 100);
}
