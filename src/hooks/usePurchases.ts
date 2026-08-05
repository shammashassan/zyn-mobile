import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as purchasesRepo from '@/repositories/purchases.repo';

export function usePurchases(params: purchasesRepo.PurchaseListParams = {}) {
  return useQuery({
    queryKey: ['purchases', params],
    queryFn: () => purchasesRepo.getAllPurchases(params),
  });
}

export function useInfinitePurchases(params: purchasesRepo.PurchaseListParams = {}, pageSize = 30) {
  return useInfiniteQuery({
    queryKey: ['purchases', 'infinite', params, pageSize],
    queryFn: ({ pageParam = 0 }) =>
      purchasesRepo.getPurchasesPaginated({ ...params, offset: pageParam, limit: pageSize }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) => {
      if (!lastPage.hasMore) return undefined;
      return allPages.length * pageSize;
    },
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

export function useVoidPurchase() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => purchasesRepo.voidPurchase(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchases'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
