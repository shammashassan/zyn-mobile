import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as salesRepo from '@/repositories/sales.repo';

export function useSales(params: salesRepo.SaleListParams = {}) {
  return useQuery({
    queryKey: ['sales', params],
    queryFn: () => salesRepo.getAllSales(params),
  });
}

export function useInfiniteSales(params: salesRepo.SaleListParams = {}, pageSize = 30) {
  return useInfiniteQuery({
    queryKey: ['sales', 'infinite', params, pageSize],
    queryFn: ({ pageParam = 0 }) =>
      salesRepo.getSalesPaginated({ ...params, offset: pageParam, limit: pageSize }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) => {
      if (!lastPage.hasMore) return undefined;
      return allPages.length * pageSize;
    },
  });
}

export function useSale(id: string | undefined) {
  return useQuery({
    queryKey: ['sales', id],
    queryFn: () => salesRepo.getSaleById(id!),
    enabled: !!id,
  });
}

export function useRecentSales(limit = 5) {
  return useQuery({
    queryKey: ['sales', 'recent', limit],
    queryFn: () => salesRepo.getRecentSales(limit),
  });
}

export function useCreateSale() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (params: salesRepo.CreateSaleParams) => salesRepo.createSale(params),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['stock-movements'] });
    },
  });
}

export function useRecordPayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ saleId, amount, method }: { saleId: string; amount: number; method?: string }) =>
      salesRepo.recordPayment(saleId, amount, method),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      queryClient.invalidateQueries({ queryKey: ['customers'] });
    },
  });
}

export function useRefundSale() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (saleId: string) => salesRepo.refundSale(saleId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['stock-movements'] });
    },
  });
}
