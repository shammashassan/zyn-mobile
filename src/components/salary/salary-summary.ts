export interface EmployeeSummaryItem {
  id: string;
  name: string;
  role?: string | null;
  phone?: string | null;
  salaryType: string;
  baseSalary: number;
  isActive?: boolean;
}

export interface PayrollHealth {
  totalEmployees: number;
  activeCount: number;
  totalMonthlyPayroll: number;
}

export function calculatePayrollHealth(employees: EmployeeSummaryItem[]): PayrollHealth {
  const activeEmployees = employees.filter((e) => e.isActive !== false);
  const totalMonthlyPayroll = activeEmployees.reduce((sum, emp) => {
    if (emp.salaryType === 'monthly') return sum + emp.baseSalary;
    if (emp.salaryType === 'weekly') return sum + emp.baseSalary * 4;
    if (emp.salaryType === 'daily') return sum + emp.baseSalary * 26;
    return sum + emp.baseSalary;
  }, 0);

  return {
    totalEmployees: employees.length,
    activeCount: activeEmployees.length,
    totalMonthlyPayroll,
  };
}

export function formatSalaryTypeBadgeText(type: string, t?: (key: any) => string): string {
  switch (type.toLowerCase()) {
    case 'monthly':
      return t ? t('salary.monthly') : 'Monthly';
    case 'weekly':
      return t ? t('salary.weekly') : 'Weekly';
    case 'daily':
      return t ? t('salary.daily') : 'Daily';
    default:
      return type;
  }
}

export function validateEmployeeForm(data: { name: string; baseSalary: string }, t?: (key: any) => string): { valid: boolean; reason?: string } {
  if (!data.name.trim()) {
    return { valid: false, reason: t ? t('salary.nameRequired') : 'Employee name is required' };
  }
  const salaryNum = parseFloat(data.baseSalary);
  if (isNaN(salaryNum) || salaryNum <= 0) {
    return { valid: false, reason: t ? t('salary.validBaseSalary') : 'Enter a valid base salary' };
  }
  return { valid: true };
}
