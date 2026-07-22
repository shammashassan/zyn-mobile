import { useQuery } from '@tanstack/react-query';
import * as reportsRepo from '@/repositories/reports.repo';

export function useSalesSummaryReport(from: number, to: number) {
  return useQuery({
    queryKey: ['reports', 'sales-summary', from, to],
    queryFn: () => reportsRepo.getSalesSummaryReport(from, to),
  });
}

export function useProfitLossReport(from: number, to: number) {
  return useQuery({
    queryKey: ['reports', 'profit-loss', from, to],
    queryFn: () => reportsRepo.getProfitLossReport(from, to),
  });
}

export function useInventoryReport() {
  return useQuery({
    queryKey: ['reports', 'inventory'],
    queryFn: () => reportsRepo.getInventoryReport(),
  });
}

export function useExpenseReport(from: number, to: number) {
  return useQuery({
    queryKey: ['reports', 'expenses', from, to],
    queryFn: () => reportsRepo.getExpenseReport(from, to),
  });
}

export function usePayrollReport(from: number, to: number) {
  return useQuery({
    queryKey: ['reports', 'payroll', from, to],
    queryFn: () => reportsRepo.getPayrollReport(from, to),
  });
}
