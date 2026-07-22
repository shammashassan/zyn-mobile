import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as categoriesRepo from '@/repositories/categories.repo';
import type { NewProductCategory } from '@/db/schema';

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesRepo.getAllCategories(),
  });
}

export function useCreateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<NewProductCategory, 'id' | 'createdAt'>) =>
      categoriesRepo.createCategory(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['categories'] }),
  });
}
