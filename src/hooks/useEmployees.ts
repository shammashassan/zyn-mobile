import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as employeesRepo from '@/repositories/employees.repo';
import type { NewEmployee } from '@/db/schema';

export function useEmployees(params: { includeInactive?: boolean } = {}) {
  return useQuery({
    queryKey: ['employees', params],
    queryFn: () => employeesRepo.getAllEmployees(params),
  });
}

export function useEmployee(id: string | undefined) {
  return useQuery({
    queryKey: ['employees', id],
    queryFn: () => employeesRepo.getEmployeeById(id!),
    enabled: !!id,
  });
}

export function useEmployeeSalaryHistory(employeeId: string | undefined) {
  return useQuery({
    queryKey: ['employees', employeeId, 'salary-history'],
    queryFn: () => employeesRepo.getEmployeeSalaryHistory(employeeId!),
    enabled: !!employeeId,
  });
}

export function useSalaryPayment(id: string | undefined) {
  return useQuery({
    queryKey: ['salary-payments', id],
    queryFn: () => employeesRepo.getSalaryPaymentById(id!),
    enabled: !!id,
  });
}

function useInvalidateEmployees() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ['employees'] });
}

export function useCreateEmployee() {
  const invalidate = useInvalidateEmployees();
  return useMutation({
    mutationFn: (data: Omit<NewEmployee, 'id' | 'createdAt' | 'updatedAt'>) =>
      employeesRepo.createEmployee(data),
    onSuccess: invalidate,
  });
}

export function useUpdateEmployee() {
  const invalidate = useInvalidateEmployees();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<NewEmployee> }) =>
      employeesRepo.updateEmployee(id, data),
    onSuccess: invalidate,
  });
}

export function useDeactivateEmployee() {
  const invalidate = useInvalidateEmployees();
  return useMutation({
    mutationFn: (id: string) => employeesRepo.deactivateEmployee(id),
    onSuccess: invalidate,
  });
}

export function usePaySalary() {
  const invalidate = useInvalidateEmployees();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (params: employeesRepo.PaySalaryParams) => employeesRepo.paySalary(params),
    onSuccess: () => {
      invalidate();
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
