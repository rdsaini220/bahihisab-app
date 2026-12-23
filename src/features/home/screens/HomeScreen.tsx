import React, { useCallback, useEffect } from 'react';
import { useRouter } from 'expo-router';
import { routes } from '@/core/navigation/routes';
import { useTheme } from '@/core/hooks/useTheme';
import { useAuthStore } from '@/core/store/auth.store';
import { useUIStore } from '@/core/store/ui.store';
import { useDashboard } from '../hooks/useDashboard';
import { useActivityList } from '@/features/activity/hooks/useActivityList';
import { DashboardContent } from '../components/DashboardContent';

export const HomeScreen: React.FC = () => {
  const router = useRouter();
  const { isDark } = useTheme();
  const { notificationsList } = useActivityList();
  const hasUnreadNotifications = notificationsList.some((n) => n.read_at === null || !n.is_read);

  // Ensure bottom tab bar is always visible on home screen
  useEffect(() => {
    useUIStore.getState().setTabBarHidden(false);
  }, []);

  // Derived state from store/hooks
  const userName = useAuthStore((s) => s.user?.name || 'User');
  const avatarUrl = useAuthStore((s) => s.user?.avatar?.url);
  const {
    dashboardData,
    isDashboardLoading,
    isDashboardError,
    dashboardError,
    isFetching,
    refetchAll,
  } = useDashboard();
  const isRefreshing = isFetching && !isDashboardLoading;

  const handleNavigateToAddTransaction = useCallback(() => {
    router.push(routes.transaction.add());
  }, [router]);

  const handleNavigateToCreateGroup = useCallback(() => {
    router.push(routes.group.create);
  }, [router]);

  return (
    <DashboardContent
      isDark={isDark}
      userName={userName}
      avatarUrl={avatarUrl}
      unreadNotifications={hasUnreadNotifications}
      dashboardData={dashboardData}
      isDashboardLoading={isDashboardLoading}
      isDashboardError={isDashboardError}
      dashboardError={dashboardError}
      isRefreshing={isRefreshing}
      refetchAll={refetchAll}
      onNavigateToAddTransaction={handleNavigateToAddTransaction}
      onNavigateToCreateGroup={handleNavigateToCreateGroup}
    />
  );
};
