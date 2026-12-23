import React, { memo } from 'react';
import { View, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { ScrollContainer } from '@/components/ui/templates/ScrollContainer';
import { Header } from '@/components/ui/organisms/Header';
import { SummaryCard } from './SummaryCard';
import { QuickActionPills } from './QuickActionPills';
import { PromoCarousel } from './PromoCarousel';
import { HubNavigationGrid } from './HubNavigationGrid';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { Text } from '@/components/ui/atoms/Text';
import { routes } from '@/core/navigation/routes';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import { useShare } from '@/core/hooks/useShare';
import { UpcomingRemindersWidget } from '@/features/debt-reminders/components/UpcomingRemindersWidget';
import { useSelectionStore } from '@/core/store/selection.store';
import { useAiStore } from '@/features/ai/store/useAiStore';
import { DashboardResponse } from '../types';

interface DashboardContentProps {
  isDark: boolean;
  userName: string;
  avatarUrl?: string;
  unreadNotifications?: boolean;
  dashboardData?: DashboardResponse;
  isDashboardLoading: boolean;
  isDashboardError?: boolean;
  dashboardError?: Error | null;
  isRefreshing: boolean;
  refetchAll: () => void;
  onNavigateToAddTransaction: () => void;
  onNavigateToCreateGroup: () => void;
}

export const DashboardContent: React.FC<DashboardContentProps> = memo(
  ({
    isDark,
    userName,
    avatarUrl,
    unreadNotifications = false,
    dashboardData,
    isDashboardLoading,
    isDashboardError,
    dashboardError,
    isRefreshing,
    refetchAll,
    onNavigateToAddTransaction,
    onNavigateToCreateGroup,
  }) => {
    const router = useRouter();
    const { colors } = useTheme();
    const { shareAppInvite } = useShare();
    const { headerTopPadding } = useSafeAreaPadding();
    const dashboardHeaderHeight = headerTopPadding + 52;

    const handleNavigateToAddFriends = () => {
      router.push(routes.contacts.list({ mode: 'addFriend' }));
    };

    const handleNavigateToScanReceipt = () => {
      router.push(routes.ocr());
    };

    const handleNavigateToQuickSplit = () => {
      router.push(routes.transaction.add({ transactionType: 'EXPENSE' }));
    };

    const handleNavigateToReports = () => {
      router.push(routes.tabs.reports);
    };

    const handleNavigateToGroups = () => {
      router.push(routes.tabs.groupFriend({ tab: 'groups' }));
    };

    const handleNavigateToFriends = () => {
      router.push(routes.tabs.groupFriend({ tab: 'friends' }));
    };

    const handleNavigateToAI = () => {
      useSelectionStore.getState().setSelectedItems([]);
      useAiStore.getState().setActiveGroupId(null);
      useAiStore.getState().setActiveFriendId(null);
      router.push(routes.tabs.ai);
    };

    const handleNavigateToTransactions = () => {
      router.push(routes.transaction.all);
    };

    return (
      <ScreenContainer>
        <Header
          variant="dashboard"
          userName={userName}
          profileImage={avatarUrl}
          unreadNotifications={unreadNotifications}
          floating={true}
          className="border-0"
        />
        <ScrollContainer
          hasTabNavigation={true}
          contentContainerStyle={{ paddingTop: dashboardHeaderHeight }}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={refetchAll}
              tintColor={isDark ? colors.white : colors.primary}
              progressViewOffset={dashboardHeaderHeight}
            />
          }
          horizontalPadding={0}>
          {/* Main Financial Summary Card (Deep Emerald Luxury) */}
          <SummaryCard
            data={dashboardData}
            isDashboardLoading={isDashboardLoading}
            isError={isDashboardError}
            errorMessage={dashboardError?.message}
            onRetry={refetchAll}
            onPressReports={handleNavigateToReports}
          />

          <AppContainer>
            {/* Quick Actions Header & Pills */}
            <View className="mb-2.5 ml-0.5 flex-row items-center justify-between">
              <Text size="l2" variant="muted" className="font-bold tracking-widest uppercase">
                Quick actions
              </Text>
            </View>
            <QuickActionPills
              onNavigateToCreateGroup={onNavigateToCreateGroup}
              onNavigateToAddFriends={handleNavigateToAddFriends}
              onNavigateToScanReceipt={handleNavigateToScanReceipt}
              onNavigateToAddTransaction={onNavigateToAddTransaction}
            />

            {/* 2x2 Segmented Hub Grid (My groups, My friends, BahiAI, All transactions) */}
            <HubNavigationGrid
              onPressGroups={handleNavigateToGroups}
              onPressFriends={handleNavigateToFriends}
              onPressAI={handleNavigateToAI}
              onPressTransactions={handleNavigateToTransactions}
            />

            {/* Feature Discovery Banner Carousel */}
            <PromoCarousel
              onScanReceipt={handleNavigateToScanReceipt}
              onQuickSplit={handleNavigateToQuickSplit}
              onMonthlyBudget={handleNavigateToReports}
              onInviteFriends={shareAppInvite}
            />

            {/* Upcoming Debt Reminders Widget */}
            <UpcomingRemindersWidget />
          </AppContainer>
        </ScrollContainer>
      </ScreenContainer>
    );
  }
);

DashboardContent.displayName = 'DashboardContent';
