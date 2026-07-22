import { useQuery } from '@tanstack/react-query';
import * as statementsRepo from '@/repositories/statements.repo';

export function useCustomerStatement(customerId: string | undefined, from: number, to: number) {
  return useQuery({
    queryKey: ['statements', 'customer', customerId, from, to],
    queryFn: () => statementsRepo.getCustomerStatement(customerId!, from, to),
    enabled: !!customerId,
  });
}

export function useSupplierStatement(supplierId: string | undefined, from: number, to: number) {
  return useQuery({
    queryKey: ['statements', 'supplier', supplierId, from, to],
    queryFn: () => statementsRepo.getSupplierStatement(supplierId!, from, to),
    enabled: !!supplierId,
  });
}
