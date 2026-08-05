export interface ExpenseItem {
  id: string;
  amount: number;
  categoryId?: string | null;
}

export interface ExpenseTotals {
  totalExpenses: number;
  totalAmount: number;
  averageAmount: number;
}

export function calculateExpenseTotals(expenses: ExpenseItem[]): ExpenseTotals {
  let totalAmount = 0;
  for (const e of expenses) {
    totalAmount += e.amount;
  }
  const totalExpenses = expenses.length;
  const averageAmount = totalExpenses > 0 ? Math.round(totalAmount / totalExpenses) : 0;

  return {
    totalExpenses,
    totalAmount,
    averageAmount,
  };
}

export function groupExpensesByCategory(expenses: ExpenseItem[]): Record<string, number> {
  const grouped: Record<string, number> = {};
  for (const e of expenses) {
    if (!e.categoryId) continue;
    grouped[e.categoryId] = (grouped[e.categoryId] || 0) + e.amount;
  }
  return grouped;
}

export function validateExpenseForm(
  {
    amount,
    categoryId,
    description,
  }: {
    amount: string;
    categoryId: string | null;
    description: string;
  },
  t?: (key: any) => string,
): { valid: boolean; reason?: string } {
  const parsedAmount = parseFloat(amount);
  if (!parsedAmount || parsedAmount <= 0) {
    return { valid: false, reason: t ? t('expenses.amountRequired') : 'Enter a valid amount' };
  }
  if (!categoryId) {
    return { valid: false, reason: t ? t('expenses.categoryRequired') : 'Select a category' };
  }
  if (!description.trim()) {
    return { valid: false, reason: t ? t('expenses.descriptionRequired') : 'Add a short description' };
  }
  return { valid: true };
}
