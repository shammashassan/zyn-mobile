import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as suppliersRepo from '@/repositories/suppliers.repo';
import type { NewSupplier } from '@/db/schema';

export function useSuppliers(params: { search?: string } = {}) {
  return useQuery({
    queryKey: ['suppliers', params],
    queryFn: () => suppliersRepo.getAllSuppliers(params),
  });
}

export function useSupplier(id: string | undefined) {
  return useQuery({
    queryKey: ['suppliers', id],
    queryFn: () => suppliersRepo.getSupplierById(id!),
    enabled: !!id,
  });
}

export function useSupplierPurchases(supplierId: string | undefined) {
  return useQuery({
    queryKey: ['suppliers', supplierId, 'purchases'],
    queryFn: () => suppliersRepo.getSupplierPurchases(supplierId!),
    enabled: !!supplierId,
  });
}

export function useSupplierPayments(supplierId: string | undefined) {
  return useQuery({
    queryKey: ['suppliers', supplierId, 'payments'],
    queryFn: () => suppliersRepo.getSupplierPayments(supplierId!),
    enabled: !!supplierId,
  });
}

function useInvalidateSuppliers() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ['suppliers'] });
    queryClient.invalidateQueries({ queryKey: ['statements'] });
  };
}

export function useCreateSupplier() {
  const invalidate = useInvalidateSuppliers();
  return useMutation({
    mutationFn: (data: Omit<NewSupplier, 'id' | 'createdAt' | 'updatedAt' | 'balance'>) =>
      suppliersRepo.createSupplier(data),
    onSuccess: invalidate,
  });
}

export function useUpdateSupplier() {
  const invalidate = useInvalidateSuppliers();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<NewSupplier> }) =>
      suppliersRepo.updateSupplier(id, data),
    onSuccess: invalidate,
  });
}

export function useDeleteSupplier() {
  const invalidate = useInvalidateSuppliers();
  return useMutation({
    mutationFn: (id: string) => suppliersRepo.deleteSupplier(id),
    onSuccess: invalidate,
  });
}

export function useRecordSupplierPayment() {
  const invalidate = useInvalidateSuppliers();
  return useMutation({
    mutationFn: (params: Parameters<typeof suppliersRepo.recordSupplierPayment>[0]) =>
      suppliersRepo.recordSupplierPayment(params),
    onSuccess: invalidate,
  });
}
