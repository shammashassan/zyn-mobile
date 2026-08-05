import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as customersRepo from '@/repositories/customers.repo';
import type { NewCustomer } from '@/db/schema';

export function useCustomers(params: { search?: string; sort?: customersRepo.CustomerSort } = {}) {
  return useQuery({
    queryKey: ['customers', params],
    queryFn: () => customersRepo.getAllCustomers(params),
  });
}

export function useCustomer(id: string | undefined) {
  return useQuery({
    queryKey: ['customers', id],
    queryFn: () => customersRepo.getCustomerById(id!),
    enabled: !!id,
  });
}

export function useCustomerSales(customerId: string | undefined) {
  return useQuery({
    queryKey: ['customers', customerId, 'sales'],
    queryFn: () => customersRepo.getCustomerSales(customerId!),
    enabled: !!customerId,
  });
}

export function useCustomerPayments(customerId: string | undefined) {
  return useQuery({
    queryKey: ['customers', customerId, 'payments'],
    queryFn: () => customersRepo.getCustomerPayments(customerId!),
    enabled: !!customerId,
  });
}

export function useCustomerStats(customerId: string | undefined) {
  return useQuery({
    queryKey: ['customers', customerId, 'stats'],
    queryFn: () => customersRepo.getCustomerStats(customerId!),
    enabled: !!customerId,
  });
}

function useInvalidateCustomers() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ['customers'] });
    queryClient.invalidateQueries({ queryKey: ['statements'] });
  };
}

export function useCreateCustomer() {
  const invalidate = useInvalidateCustomers();
  return useMutation({
    mutationFn: (data: Omit<NewCustomer, 'id' | 'createdAt' | 'updatedAt' | 'balance'>) =>
      customersRepo.createCustomer(data),
    onSuccess: invalidate,
  });
}

export function useUpdateCustomer() {
  const invalidate = useInvalidateCustomers();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<NewCustomer> }) =>
      customersRepo.updateCustomer(id, data),
    onSuccess: invalidate,
  });
}

export function useDeleteCustomer() {
  const invalidate = useInvalidateCustomers();
  return useMutation({
    mutationFn: (id: string) => customersRepo.deleteCustomer(id),
    onSuccess: invalidate,
  });
}

export function useRecordCustomerPayment() {
  const invalidate = useInvalidateCustomers();
  return useMutation({
    mutationFn: (params: Parameters<typeof customersRepo.recordCustomerPayment>[0]) =>
      customersRepo.recordCustomerPayment(params),
    onSuccess: invalidate,
  });
}
