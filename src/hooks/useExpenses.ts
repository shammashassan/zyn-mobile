import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as expensesRepo from '@/repositories/expenses.repo';
import type { NewExpense } from '@/db/schema';

export function useExpenseCategories() {
  return useQuery({
    queryKey: ['expense-categories'],
    queryFn: () => expensesRepo.getAllExpenseCategories(),
  });
}

export function useExpenses(params: expensesRepo.ExpenseListParams = {}) {
  return useQuery({
    queryKey: ['expenses', params],
    queryFn: () => expensesRepo.getAllExpenses(params),
  });
}

export function useInfiniteExpenses(params: expensesRepo.ExpenseListParams = {}, pageSize = 30) {
  return useInfiniteQuery({
    queryKey: ['expenses', 'infinite', params, pageSize],
    queryFn: ({ pageParam = 0 }) =>
      expensesRepo.getExpensesPaginated({ ...params, offset: pageParam, limit: pageSize }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) => {
      if (!lastPage.hasMore) return undefined;
      return allPages.length * pageSize;
    },
  });
}

export function useExpense(id: string | undefined) {
  return useQuery({
    queryKey: ['expenses', id],
    queryFn: () => expensesRepo.getExpenseById(id!),
    enabled: !!id,
  });
}

function useInvalidateExpenses() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ['expenses'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  };
}

export function useCreateExpense() {
  const invalidate = useInvalidateExpenses();
  return useMutation({
    mutationFn: (data: Omit<NewExpense, 'id' | 'createdAt' | 'updatedAt'>) =>
      expensesRepo.createExpense(data),
    onSuccess: invalidate,
  });
}

export function useUpdateExpense() {
  const invalidate = useInvalidateExpenses();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<NewExpense> }) =>
      expensesRepo.updateExpense(id, data),
    onSuccess: invalidate,
  });
}

export function useDeleteExpense() {
  const invalidate = useInvalidateExpenses();
  return useMutation({
    mutationFn: (id: string) => expensesRepo.deleteExpense(id),
    onSuccess: invalidate,
  });
}
