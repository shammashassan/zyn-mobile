import { useQuery } from '@tanstack/react-query';
import * as dashboardRepo from '@/repositories/dashboard.repo';

export function useDashboardKpis() {
  return useQuery({
    queryKey: ['dashboard', 'kpis'],
    queryFn: () => dashboardRepo.getDashboardKpis(),
  });
}

export function useSevenDayTrend() {
  return useQuery({
    queryKey: ['dashboard', 'trend'],
    queryFn: () => dashboardRepo.getSevenDayTrend(),
  });
}

export function useRecentActivity() {
  return useQuery({
    queryKey: ['dashboard', 'activity'],
    queryFn: () => dashboardRepo.getRecentActivity(),
  });
}
