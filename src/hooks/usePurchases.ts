import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as purchasesRepo from '@/repositories/purchases.repo';

export function usePurchases() {
  return useQuery({
    queryKey: ['purchases'],
    queryFn: () => purchasesRepo.getAllPurchases(),
  });
}

export function usePurchase(id: string | undefined) {
  return useQuery({
    queryKey: ['purchases', id],
    queryFn: () => purchasesRepo.getPurchaseById(id!),
    enabled: !!id,
  });
}

export function useCreatePurchase() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (params: purchasesRepo.CreatePurchaseParams) => purchasesRepo.createPurchase(params),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchases'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['suppliers'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['stock-movements'] });
    },
  });
}
