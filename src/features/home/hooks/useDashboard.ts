import { useAppQuery } from '@/core/hooks/useAppQuery';
import { queryKeys } from '@/core/constants/queryKeys';
import { DashboardResponse } from '../types';

export const useDashboard = () => {
  const dashboardQuery = useAppQuery<DashboardResponse>({
    queryKey: queryKeys.dashboard,
    endpoint: '/reports/dashboard',
    policy: 'list',
  });

  const refetchAll = async () => {
    await dashboardQuery.refetch();
  };

  const isDashboardLoading = dashboardQuery.isLoading;
  const isDashboardError = dashboardQuery.isError;
  const dashboardError = dashboardQuery.error;
  const isRefetching = dashboardQuery.isRefetching;
  const isFetching = dashboardQuery.isFetching;

  return {
    dashboardData: dashboardQuery.data,
    isDashboardLoading,
    isDashboardError,
    dashboardError,
    isRefetching,
    isFetching,
    refetchAll,
  };
};
