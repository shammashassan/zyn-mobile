import { eq, asc, desc } from 'drizzle-orm';
import { db } from '@/db/client';
import { employees, salaryPayments, type NewEmployee } from '@/db/schema';
import { uuid } from '@/lib/uuid';

export async function getAllEmployees(params: { includeInactive?: boolean } = {}) {
  return db
    .select()
    .from(employees)
    .where(params.includeInactive ? undefined : eq(employees.isActive, true))
    .orderBy(asc(employees.name));
}

export async function getEmployeeById(id: string) {
  const result = db.select().from(employees).where(eq(employees.id, id)).get();
  return result ?? null;
}

export async function createEmployee(data: Omit<NewEmployee, 'id' | 'createdAt' | 'updatedAt'>) {
  const now = Date.now();
  return db
    .insert(employees)
    .values({ id: uuid(), createdAt: now, updatedAt: now, ...data })
    .returning()
    .get();
}

export async function updateEmployee(id: string, data: Partial<NewEmployee>) {
  return db
    .update(employees)
    .set({ ...data, updatedAt: Date.now() })
    .where(eq(employees.id, id))
    .returning()
    .get();
}

export async function deactivateEmployee(id: string) {
  return db
    .update(employees)
    .set({ isActive: false, updatedAt: Date.now() })
    .where(eq(employees.id, id))
    .returning()
    .get();
}

export async function getEmployeeSalaryHistory(employeeId: string) {
  return db
    .select()
    .from(salaryPayments)
    .where(eq(salaryPayments.employeeId, employeeId))
    .orderBy(desc(salaryPayments.paymentDate));
}

export async function getSalaryPaymentById(id: string) {
  return db.select().from(salaryPayments).where(eq(salaryPayments.id, id)).get();
}

export interface PaySalaryParams {
  employeeId: string;
  periodLabel: string;
  periodStart: number;
  periodEnd: number;
  baseSalary: number;
  bonuses?: number;
  deductions?: number;
  paymentMethod: string;
  notes?: string;
}

export async function paySalary(params: PaySalaryParams) {
  const {
    employeeId,
    periodLabel,
    periodStart,
    periodEnd,
    baseSalary,
    bonuses = 0,
    deductions = 0,
    paymentMethod,
    notes,
  } = params;
  const netSalary = baseSalary + bonuses - deductions;
  const now = Date.now();

  return db
    .insert(salaryPayments)
    .values({
      id: uuid(),
      employeeId,
      periodLabel,
      periodStart,
      periodEnd,
      baseSalary,
      bonuses,
      deductions,
      netSalary,
      paymentDate: now,
      paymentMethod,
      status: 'paid',
      notes: notes ?? null,
      createdAt: now,
    })
    .returning()
    .get();
}
