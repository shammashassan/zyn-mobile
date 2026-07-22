import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as productsRepo from '@/repositories/products.repo';
import type { NewProduct } from '@/db/schema';

export function useProducts(params: productsRepo.ProductListParams = {}) {
  return useQuery({
    queryKey: ['products', params],
    queryFn: () => productsRepo.getAllProducts(params),
  });
}

export function useProduct(id: string | undefined) {
  return useQuery({
    queryKey: ['products', id],
    queryFn: () => productsRepo.getProductById(id!),
    enabled: !!id,
  });
}

export function useLowStockProducts() {
  return useQuery({
    queryKey: ['products', 'low-stock'],
    queryFn: () => productsRepo.getLowStockProducts(),
  });
}

export function useStockMovements(productId: string | undefined) {
  return useQuery({
    queryKey: ['stock-movements', productId],
    queryFn: () => productsRepo.getStockMovements(productId!),
    enabled: !!productId,
  });
}

export function useNextSku() {
  return useQuery({
    queryKey: ['products', 'next-sku'],
    queryFn: () => productsRepo.getNextSku(),
  });
}

function useInvalidateProducts() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ['products'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    queryClient.invalidateQueries({ queryKey: ['stock-movements'] });
  };
}

export function useCreateProduct() {
  const invalidate = useInvalidateProducts();
  return useMutation({
    mutationFn: (data: Omit<NewProduct, 'id' | 'createdAt' | 'updatedAt'>) =>
      productsRepo.createProduct(data),
    onSuccess: invalidate,
  });
}

export function useUpdateProduct() {
  const invalidate = useInvalidateProducts();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<NewProduct> }) =>
      productsRepo.updateProduct(id, data),
    onSuccess: invalidate,
  });
}

export function useDeactivateProduct() {
  const invalidate = useInvalidateProducts();
  return useMutation({
    mutationFn: (id: string) => productsRepo.deactivateProduct(id),
    onSuccess: invalidate,
  });
}

export function useAdjustStock() {
  const invalidate = useInvalidateProducts();
  return useMutation({
    mutationFn: (params: Parameters<typeof productsRepo.adjustStock>[0]) =>
      productsRepo.adjustStock(params),
    onSuccess: invalidate,
  });
}
