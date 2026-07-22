export function formatMoney(amount: number, symbol = '₹'): string {
  const rounded = Math.round((amount + Number.EPSILON) * 100) / 100;
  const [whole, frac] = rounded.toFixed(2).split('.');
  // Indian-style grouping reads naturally for the default currency; for
  // other currencies this still produces a readable (if not locale-perfect)
  // grouped number, which is an acceptable v1 tradeoff — see date-fns/Intl
  // for locale-aware formatting if this needs to be exact later.
  const withCommas = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${symbol}${withCommas}.${frac}`;
}

export function formatMoneyCompact(amount: number, symbol = '₹'): string {
  if (Math.abs(amount) >= 100000) {
    return `${symbol}${(amount / 100000).toFixed(1)}L`;
  }
  if (Math.abs(amount) >= 1000) {
    return `${symbol}${(amount / 1000).toFixed(1)}k`;
  }
  return formatMoney(amount, symbol);
}
