import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { FlashListProps } from '@shopify/flash-list';
import { Ionicons } from '@expo/vector-icons';

import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { Header } from '@/components/ui/organisms/Header';
import { AppFlashList } from '@/components/ui/organisms/AppFlashList';
import { FilterChipBar, FilterChipOption } from '@/components/ui/molecules/FilterChipBar';
import { AppPressable } from '@/components/ui/atoms/AppPressable';
import { Text } from '@/components/ui/atoms/Text';
import { EmptyState } from '@/components/feedback/EmptyState';
import { useAppDialog } from '@/core/alert-dialog/useAppDialogStore';
import { useAuthStore } from '@/core/store/auth.store';
import { useUIStore } from '@/core/store/ui.store';
import { useTheme } from '@/core/hooks/useTheme';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { toast } from '@/components/primitives/toast/toast';
import { routes } from '@/core/navigation/routes';
import { cn } from '@/utils/cn';
import { useMyGroups } from '@/features/groups/hooks/useGroupsList';

import {
  useAllDebtReminders,
  useDebtReminderSummary,
  useDeleteDebtReminder,
  useMyReminderFriends,
  useUpdateDebtReminder,
} from '../hooks/useDebtReminders';
import { DebtReminder, ReminderDirection } from '../types/debtReminder.types';
import { DebtReminderCard } from '../components/DebtReminderCard';
import { MarkAsDoneModal } from '../components/MarkAsDoneModal';
import { RemindersSummaryCard } from '../components/RemindersSummaryCard';
import { GroupFriendPickerModal } from '../components/GroupFriendPickerModal';

type ReminderStatusTab = 'ALL' | 'UPCOMING' | 'OVERDUE' | 'PAID';

const reminderKeyExtractor = (item: DebtReminder) => item.id;

type SafeFlashListProps<T> = FlashListProps<T>;
const SafeFlashList = AppFlashList as unknown as React.ComponentType<
  SafeFlashListProps<DebtReminder>
>;

interface PaginatedItemsWrapper {
  items?: DebtReminder[];
}

function extractReminderPageItems(pageData: unknown): DebtReminder[] {
  if (Array.isArray(pageData)) {
    return pageData as DebtReminder[];
  }
  if (pageData && typeof pageData === 'object' && 'items' in pageData) {
    const wrapped = pageData as PaginatedItemsWrapper;
    return Array.isArray(wrapped.items) ? wrapped.items : [];
  }
  return [];
}

const DIRECTION_OPTIONS: readonly { value: ReminderDirection; label: string }[] = [
  { value: 'ALL', label: 'All' },
  { value: 'TO_PAY', label: 'You Pay' },
  { value: 'TO_RECEIVE', label: 'You Get' },
];

export const AllRemindersScreen: React.FC = () => {
  const router = useRouter();
  const { colors: themeColors, isDark } = useTheme();
  const { normalScrollStyle } = useSafeAreaPadding();
  const myId = useAuthStore((state) => state.user?.id);
  const isBalanceHidden = useUIStore((state) => state.isBalanceHidden);
  const { confirm } = useAppDialog();

  const mutedIconHex = isDark ? themeColors.dark.mutedForeground : themeColors.mutedForeground;

  const [statusTab, setStatusTab] = useState<ReminderStatusTab>('ALL');
  const [direction, setDirection] = useState<ReminderDirection>('ALL');
  const [selectedGroupId, setSelectedGroupId] = useState<string | undefined>(undefined);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [activeReminderToMark, setActiveReminderToMark] = useState<DebtReminder | null>(null);

  const { groupsList, isLoading: isLoadingGroups, refetch: refetchGroups } = useMyGroups();
  const {
    friendsList,
    isLoading: isLoadingFriends,
    refetch: refetchFriends,
  } = useMyReminderFriends();

  const selectedContextMeta = useMemo(() => {
    if (!selectedGroupId) {
      return {
        label: 'Groups & Friends',
        isFriend: false,
      };
    }

    const matchedGroup = groupsList.find((g) => g.id === selectedGroupId);
    if (matchedGroup) {
      return {
        label: matchedGroup.display_title?.trim() || matchedGroup.name,
        isFriend: false,
      };
    }

    const matchedFriend = friendsList.find((f) => f.friend_group_id === selectedGroupId);
    if (matchedFriend) {
      return {
        label: matchedFriend.name || 'Friend',
        isFriend: true,
      };
    }

    return {
      label: 'Selected Space',
      isFriend: false,
    };
  }, [selectedGroupId, groupsList, friendsList]);

  const queryFilters = useMemo(() => {
    if (statusTab === 'UPCOMING') {
      return {
        status: 'PENDING' as const,
        includeOverdue: false,
        upcomingOnly: true,
        direction,
        groupId: selectedGroupId,
      };
    }
    if (statusTab === 'OVERDUE') {
      return {
        status: 'OVERDUE' as const,
        includeOverdue: true,
        upcomingOnly: false,
        direction,
        groupId: selectedGroupId,
      };
    }
    if (statusTab === 'PAID') {
      return {
        status: 'PAID' as const,
        includeOverdue: false,
        upcomingOnly: false,
        direction,
        groupId: selectedGroupId,
      };
    }
    return {
      status: undefined,
      includeOverdue: true,
      upcomingOnly: false,
      direction,
      groupId: selectedGroupId,
    };
  }, [statusTab, direction, selectedGroupId]);

  const {
    data,
    isLoading,
    isError,
    refetch,
    isRefetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useAllDebtReminders(queryFilters);

  const {
    data: summary,
    isLoading: isSummaryLoading,
    refetch: refetchSummary,
  } = useDebtReminderSummary(selectedGroupId);

  const updateMutation = useUpdateDebtReminder();
  const deleteMutation = useDeleteDebtReminder();

  const reminders = useMemo(() => {
    if (!data?.pages) return [];
    return data.pages.flatMap((page) => extractReminderPageItems(page.data));
  }, [data?.pages]);

  const statusChipOptions = useMemo<FilterChipOption<ReminderStatusTab>[]>(() => {
    const allCount = summary ? summary.pending_count + summary.paid_count : undefined;
    return [
      { value: 'ALL', label: 'All', count: allCount },
      { value: 'UPCOMING', label: 'Upcoming', count: summary?.upcoming_count },
      { value: 'OVERDUE', label: 'Overdue', count: summary?.overdue_count },
      { value: 'PAID', label: 'Paid', count: summary?.paid_count },
    ];
  }, [summary]);

  const hasActiveFilters = statusTab !== 'ALL' || direction !== 'ALL' || Boolean(selectedGroupId);

  const handleResetFilters = useCallback(() => {
    setStatusTab('ALL');
    setDirection('ALL');
    setSelectedGroupId(undefined);
  }, []);

  const handleRefresh = useCallback(() => {
    void Promise.all([refetch(), refetchSummary()]);
  }, [refetch, refetchSummary]);

  const handleRefreshSpaces = useCallback(() => {
    void Promise.all([refetchGroups(), refetchFriends()]);
  }, [refetchGroups, refetchFriends]);

  const handleLoadMore = useCallback(() => {
    if (!isFetchingNextPage && hasNextPage) {
      void fetchNextPage();
    }
  }, [isFetchingNextPage, hasNextPage, fetchNextPage]);

  const handleToggleDirection = useCallback((target: Exclude<ReminderDirection, 'ALL'>) => {
    setDirection((prev) => (prev === target ? 'ALL' : target));
  }, []);

  const handleMarkOnly = useCallback(
    async (reminder: DebtReminder) => {
      setActiveReminderToMark(null);
      try {
        await updateMutation.mutateAsync({
          reminderId: reminder.id,
          status: 'PAID',
          settled_amount: reminder.amount,
        });
        toast.success('Reminder marked as paid');
      } catch {
        toast.error('Failed to update reminder status');
      }
    },
    [updateMutation]
  );

  const handleMarkAndAddTransaction = useCallback(
    (reminder: DebtReminder) => {
      setActiveReminderToMark(null);
      router.push(
        routes.transaction.add({
          source: 'DEBT_REMINDER',
          reminderId: reminder.id,
          amount: reminder.amount.toString(),
          transactionType: 'SETTLEMENT',
          description: 'Settled Debt',
          groupId: reminder.group_id || undefined,
          payerId: reminder.from_user_id || undefined,
          friendId: reminder.to_user_id || undefined,
        })
      );
    },
    [router]
  );

  const handleDeleteReminder = useCallback(
    (reminderId: string) => {
      confirm({
        title: 'Delete Reminder',
        description: 'Are you sure you want to delete this debt reminder?',
        confirmLabel: 'Delete',
        cancelLabel: 'Cancel',
        destructive: true,
        onConfirm: async () => {
          try {
            await deleteMutation.mutateAsync(reminderId);
            toast.success('Reminder deleted');
          } catch {
            toast.error('Failed to delete reminder');
          }
        },
      });
    },
    [confirm, deleteMutation]
  );

  const handleCardPress = useCallback(
    (
      grpId: string,
      grpName?: string,
      displayTitle?: string,
      meta?: { friendName?: string; friendId?: string }
    ) => {
      router.push(
        routes.group.reminders(grpId, {
          groupName: grpName || undefined,
          displayTitle: displayTitle || undefined,
          friendName: meta?.friendName || undefined,
          friendId: meta?.friendId || undefined,
        })
      );
    },
    [router]
  );

  const renderReminder = useCallback(
    ({ item }: { item: DebtReminder }) => (
      <DebtReminderCard
        item={item}
        myId={myId}
        onMarkStatus={(rem) => setActiveReminderToMark(rem)}
        onDelete={handleDeleteReminder}
        onCardPress={handleCardPress}
      />
    ),
    [myId, handleDeleteReminder, handleCardPress]
  );

  const headerSubtitle = selectedGroupId
    ? `${selectedContextMeta.isFriend ? 'Friend' : 'Group'} · ${selectedContextMeta.label}`
    : 'Across groups & friends';

  return (
    <ScreenContainer>
      <Header
        variant="navigation"
        title="All Reminders"
        subtitle={headerSubtitle}
        showBackButton={true}
        rightActions={
          hasActiveFilters ? (
            <AppPressable
              onPress={handleResetFilters}
              className="border-border bg-muted overflow-hidden rounded-full border px-3 py-1.5">
              <Text size="l2" className="text-foreground font-semibold">
                Reset
              </Text>
            </AppPressable>
          ) : undefined
        }
      />

      {/* Reports-styled Gradient Hero Summary Card */}
      <AppContainer className="pt-2.5">
        <RemindersSummaryCard
          totalToPay={summary?.total_to_pay ?? 0}
          totalToReceive={summary?.total_to_receive ?? 0}
          netBalance={summary?.net_balance}
          overdueCount={summary?.overdue_count ?? 0}
          upcomingCount={summary?.upcoming_count ?? 0}
          direction={direction}
          onToggleDirection={handleToggleDirection}
          contextLabel={selectedContextMeta.label}
          isBalanceHidden={isBalanceHidden}
          isLoading={isSummaryLoading && !summary}
        />
      </AppContainer>

      {/* Top Status Filter Chips */}
      <View className="mt-2">
        <FilterChipBar
          options={statusChipOptions}
          selectedValue={statusTab}
          onSelect={setStatusTab}
        />
      </View>

      {/* Secondary Filter Row: Direction (All / You Pay / You Get) + Full-Page Groups & Friends Picker */}
      <View className="border-border/60 border-b pb-2.5">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 4,
            gap: 8,
            alignItems: 'center',
          }}>
          {DIRECTION_OPTIONS.map((opt) => {
            const isActive = direction === opt.value;
            const activePillClass =
              opt.value === 'TO_PAY'
                ? 'border-expense bg-expense-soft'
                : opt.value === 'TO_RECEIVE'
                  ? 'border-income bg-income-soft'
                  : 'border-primary bg-primary-soft';
            const activeTextClass =
              opt.value === 'TO_PAY'
                ? 'text-expense font-semibold'
                : opt.value === 'TO_RECEIVE'
                  ? 'text-income font-semibold'
                  : 'text-primary font-semibold';

            return (
              <AppPressable
                key={opt.value}
                onPress={() => setDirection(opt.value)}
                haptic="selection"
                className={cn(
                  'overflow-hidden rounded-full border px-3.5 py-1.5',
                  isActive ? activePillClass : 'border-border bg-card'
                )}>
                <Text
                  size="l2"
                  className={cn(isActive ? activeTextClass : 'text-muted-foreground font-medium')}>
                  {opt.label}
                </Text>
              </AppPressable>
            );
          })}

          <View className="bg-border mx-0.5 h-4 w-px" />

          <AppPressable
            onPress={() => setPickerVisible(true)}
            haptic="selection"
            className={cn(
              'flex-row items-center gap-x-1.5 overflow-hidden rounded-full border px-3.5 py-1.5',
              selectedGroupId ? 'border-primary bg-primary-soft' : 'border-border bg-card'
            )}>
            <Ionicons
              name={selectedContextMeta.isFriend ? 'person-outline' : 'people-outline'}
              size={14}
              color={selectedGroupId ? themeColors.primary : mutedIconHex}
            />
            <Text
              size="l2"
              numberOfLines={1}
              className={cn(
                'max-w-40 font-medium',
                selectedGroupId ? 'text-primary font-semibold' : 'text-muted-foreground'
              )}>
              {selectedContextMeta.label}
            </Text>
            <Ionicons
              name="chevron-down"
              size={13}
              color={selectedGroupId ? themeColors.primary : mutedIconHex}
            />
          </AppPressable>
        </ScrollView>
      </View>

      {/* Reminders Feed */}
      <AppContainer className="flex-1">
        <View className="flex-1 pt-3">
          {isLoading ? (
            <View className="flex-1 items-center justify-center">
              <ActivityIndicator size="large" color={themeColors.primary} />
            </View>
          ) : isError ? (
            <EmptyState
              title="Failed to Load Reminders"
              description="Something went wrong while fetching your reminders."
              icon="alert-circle-outline"
              actionLabel="Retry"
              onAction={handleRefresh}
              type="error"
              buttonVariant="primary"
              className="my-4"
            />
          ) : reminders.length === 0 ? (
            <EmptyState
              title={hasActiveFilters ? 'No Matching Reminders' : 'No Reminders Yet'}
              description={
                hasActiveFilters
                  ? 'No reminders match your active filters.'
                  : 'Debt reminders from your groups and friends will appear here.'
              }
              icon="notifications-off-outline"
              actionLabel={hasActiveFilters ? 'Clear Filters' : 'Go Back'}
              onAction={
                hasActiveFilters
                  ? handleResetFilters
                  : () => (router.canGoBack() ? router.back() : router.replace(routes.tabs.home))
              }
              buttonVariant={hasActiveFilters ? 'primary' : 'outline'}
              className="my-4"
            />
          ) : (
            <SafeFlashList
              data={reminders}
              keyExtractor={reminderKeyExtractor}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={normalScrollStyle}
              refreshControl={
                <RefreshControl
                  refreshing={isRefetching}
                  onRefresh={handleRefresh}
                  tintColor={themeColors.primary}
                />
              }
              renderItem={renderReminder}
              onEndReached={handleLoadMore}
              onEndReachedThreshold={0.4}
              ListFooterComponent={
                isFetchingNextPage ? (
                  <View className="py-4">
                    <ActivityIndicator size="small" color={themeColors.primary} />
                  </View>
                ) : null
              }
            />
          )}
        </View>
      </AppContainer>

      {/* Full-Page Groups & Friends Selector Modal (modeled on Transaction context selector) */}
      <GroupFriendPickerModal
        visible={pickerVisible}
        onClose={() => setPickerVisible(false)}
        selectedGroupId={selectedGroupId}
        onSelectGroupId={setSelectedGroupId}
        groupsList={groupsList}
        friendsList={friendsList}
        isLoading={isLoadingGroups || isLoadingFriends}
        onRefresh={handleRefreshSpaces}
      />

      {/* Mark as Paid Modal */}
      <MarkAsDoneModal
        visible={!!activeReminderToMark}
        onClose={() => setActiveReminderToMark(null)}
        reminder={activeReminderToMark}
        onMarkOnly={handleMarkOnly}
        onMarkAndAddTransaction={handleMarkAndAddTransaction}
      />
    </ScreenContainer>
  );
};
