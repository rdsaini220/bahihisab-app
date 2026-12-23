import { AppFlashList } from '@/components/ui/organisms/AppFlashList';
import React, { useState, useRef, useCallback } from 'react';
import { View, ActivityIndicator, RefreshControl } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { FlashListProps } from '@shopify/flash-list';
import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { Ionicons } from '@expo/vector-icons';

import { AppContainer } from '@/components/ui/templates/AppContainer';
import { Header } from '@/components/ui/organisms/Header';
import { Button } from '@/components/ui/atoms/Button';
import { EmptyState } from '@/components/feedback/EmptyState';
import { useAppDialog } from '@/core/alert-dialog/useAppDialogStore';
import { useAuthStore } from '@/core/store/auth.store';
import { useTheme } from '@/core/hooks/useTheme';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { toast } from '@/components/primitives/toast/toast';
import { useAppQClient } from '@/core/hooks/useAppQClient';

import {
  useGroupDebtReminders,
  useUpdateDebtReminder,
  useDeleteDebtReminder,
  DEBT_REMINDERS_QUERY_KEYS,
} from '../hooks/useDebtReminders';
import { DebtReminder } from '../types/debtReminder.types';
import { DebtReminderCard } from '../components/DebtReminderCard';
import { MarkAsDoneModal } from '../components/MarkAsDoneModal';
import { CreateDebtReminderSheet } from '../components/CreateDebtReminderSheet';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { routes } from '@/core/navigation/routes';

import {
  useGroupDetailsQuery,
  useGroupBalancesQuery,
  useGroupLedgerQuery,
} from '@/features/group-details/hooks/useGroupDetails';
import { SettingsSectionHeader } from '@/features/group-details/components/common/SettingsListRow';
import { deriveBalancesFromLedger } from '@/features/group-details/utils/groupDetailsHelper';

const reminderKeyExtractor = (item: DebtReminder) => item.id;

type SafeFlashListProps<T> = FlashListProps<T>;
const SafeFlashList = AppFlashList as unknown as React.ComponentType<
  SafeFlashListProps<DebtReminder>
>;

interface GroupRemindersScreenProps {
  groupId?: string;
  groupName?: string;
  displayTitle?: string;
  friendName?: string;
  friendId?: string;
}

export const GroupRemindersScreen: React.FC<GroupRemindersScreenProps> = (props) => {
  const router = useRouter();
  const searchParams = useLocalSearchParams<{
    groupId?: string;
    groupName?: string;
    displayTitle?: string;
    friendName?: string;
    friendId?: string;
  }>();

  const groupId = props.groupId || searchParams.groupId || '';
  const groupName = props.groupName || searchParams.groupName;
  const displayTitle = props.displayTitle || searchParams.displayTitle;
  const friendName = props.friendName || searchParams.friendName;
  const friendId = props.friendId || searchParams.friendId;

  const { colors: themeColors } = useTheme();
  const { normalScrollStyle } = useSafeAreaPadding();
  const myId = useAuthStore((state) => state.user?.id);

  const { data: groupDetails } = useGroupDetailsQuery(groupId);
  const { data: balanceData } = useGroupBalancesQuery(groupId);
  const { data: ledgerData } = useGroupLedgerQuery(groupId);

  const memberOptions = React.useMemo(() => {
    const isFriendGroup = groupDetails?.group_type === 'FRIEND';
    const friendNetBalance = groupDetails?.overall_net_balance || 0;
    const friendNetStatus = groupDetails?.overall_net_status || '';

    let balances = balanceData?.balances?.filter((b) => b.amount > 0) || [];
    if (balances.length === 0 && ledgerData?.ledgers) {
      const derived = deriveBalancesFromLedger(ledgerData.ledgers, String(myId));
      balances = derived.balances;
    }

    return (groupDetails?.members || []).map((m) => {
      if (String(m.user_id) === String(myId)) {
        return {
          user_id: String(m.user_id),
          name: m.name || 'Member',
          avatar_url: m.avatar?.url,
          net_balance: 0,
        };
      }

      if (isFriendGroup && friendNetBalance !== 0) {
        let netBalance = Math.abs(friendNetBalance);
        if (friendNetStatus?.toUpperCase() === 'YOU_PAY') {
          netBalance = -netBalance;
        }
        return {
          user_id: String(m.user_id),
          name: m.name || 'Member',
          avatar_url: m.avatar?.url,
          net_balance: netBalance,
        };
      }

      const b = balances.find((bal) => String(bal.user_id) === String(m.user_id));
      let netBalance = 0;
      if (b) {
        netBalance = b.status === 'YOU_GET' ? b.amount : -b.amount;
      }
      return {
        user_id: String(m.user_id),
        name: m.name || 'Member',
        avatar_url: m.avatar?.url,
        net_balance: netBalance,
      };
    });
  }, [groupDetails, balanceData?.balances, ledgerData?.ledgers, myId]);

  const {
    data,
    isLoading,
    isError,
    refetch,
    isRefetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useGroupDebtReminders(groupId, !!groupId);

  const updateMutation = useUpdateDebtReminder();
  const deleteMutation = useDeleteDebtReminder();
  const { confirm } = useAppDialog();
  const { updateCache } = useAppQClient();

  const createReminderSheetRef = useRef<BottomSheetModal>(null);
  const [activeReminderToMark, setActiveReminderToMark] = useState<DebtReminder | null>(null);

  const reminders = React.useMemo(() => {
    if (!data?.pages) return [];
    return data.pages.flatMap((page) => {
      if (Array.isArray(page.data)) return page.data;
      if (page.data && typeof page.data === 'object' && 'items' in page.data)
        return (page.data as any).items;
      return [];
    });
  }, [data?.pages]);

  const handleMarkOnly = async (reminder: DebtReminder) => {
    setActiveReminderToMark(null);
    try {
      await updateMutation.mutateAsync(
        {
          reminderId: reminder.id,
          status: 'PAID',
          settled_amount: reminder.amount,
        },
        {
          onSuccess: (updatedReminder) => {
            toast.success('Reminder marked as PAID');

            updateCache({
              type: 'update',
              queryKey: DEBT_REMINDERS_QUERY_KEYS.group(groupId),
              data: updatedReminder || {
                ...reminder,
                status: 'PAID',
                settled_amount: reminder.amount,
              },
              isInfinite: true,
            });

            updateCache({
              type: 'update',
              queryKey: DEBT_REMINDERS_QUERY_KEYS.upcoming(15),
              data: updatedReminder || {
                ...reminder,
                status: 'PAID',
                settled_amount: reminder.amount,
              },
              isInfinite: false,
            });
          },
        }
      );
    } catch {
      toast.error('Failed to update reminder status');
    }
  };

  const handleMarkAndAddTransaction = (reminder: DebtReminder) => {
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
  };

  const handleDelete = useCallback(
    async (reminderId: string) => {
      try {
        await deleteMutation.mutateAsync(reminderId);
        toast.success('Reminder deleted');
      } catch {
        toast.error('Failed to delete reminder');
      }
    },
    [deleteMutation]
  );

  const confirmMarkStatus = useCallback((reminder: DebtReminder) => {
    setActiveReminderToMark(reminder);
  }, []);

  const confirmDelete = useCallback(
    (reminderId: string) => {
      confirm({
        title: 'Delete Reminder',
        description: 'Are you sure you want to delete this debt reminder?',
        confirmLabel: 'Delete',
        destructive: true,
        onConfirm: async () => {
          await handleDelete(reminderId);
        },
      });
    },
    [confirm, handleDelete]
  );

  const renderReminder = useCallback(
    ({ item, index }: { item: DebtReminder; index: number }) => (
      <DebtReminderCard
        item={item}
        myId={myId}
        variant="flat"
        showDivider={index < reminders.length - 1}
        onMarkStatus={confirmMarkStatus}
        onDelete={confirmDelete}
      />
    ),
    [myId, reminders.length, confirmMarkStatus, confirmDelete]
  );
  const handleLoadMore = useCallback(() => {
    if (!isFetchingNextPage && hasNextPage) void fetchNextPage();
  }, [isFetchingNextPage, hasNextPage, fetchNextPage]);

  const otherMember = React.useMemo(() => {
    return groupDetails?.members?.find((m) => String(m.user_id) !== String(myId));
  }, [groupDetails?.members, myId]);

  const targetGroupId = groupId || reminders.find((r) => r.group_id)?.group_id || '';

  const isFriendConversation = React.useMemo(() => {
    if (groupDetails?.group_type) {
      return groupDetails.group_type === 'FRIEND';
    }
    if (friendId || searchParams.friendId || friendName || searchParams.friendName) {
      return true;
    }
    if (reminders.length > 0) {
      const hasDirectUser = reminders.some(
        (r) => String(r.from_user_id) === String(myId) || String(r.to_user_id) === String(myId)
      );
      if (hasDirectUser && !groupName?.toLowerCase().includes('group')) {
        return true;
      }
    }
    return false;
  }, [
    groupDetails?.group_type,
    friendId,
    searchParams.friendId,
    friendName,
    searchParams.friendName,
    reminders,
    myId,
    groupName,
  ]);

  const resolvedFriendId = React.useMemo(() => {
    if (friendId) return String(friendId);
    if (searchParams.friendId) return String(searchParams.friendId);
    if (otherMember?.user_id) return String(otherMember.user_id);
    const rem = reminders.find((r) => r.from_user_id || r.to_user_id);
    if (rem) {
      return String(rem.from_user_id) === String(myId)
        ? String(rem.to_user_id)
        : String(rem.from_user_id);
    }
    return undefined;
  }, [friendId, searchParams.friendId, otherMember?.user_id, reminders, myId]);

  const cleanedDisplayTitle = React.useMemo(() => {
    if (!displayTitle) return '';
    return displayTitle.replace(/\s+Reminders$/i, '').trim();
  }, [displayTitle]);

  const cleanedGroupName = React.useMemo(() => {
    if (!groupName) return '';
    return groupName.replace(/\s+Reminders$/i, '').trim();
  }, [groupName]);

  const reminderFriendName = React.useMemo(() => {
    if (!reminders || reminders.length === 0) return undefined;
    const first = reminders[0];
    if (String(first.from_user_id) === String(myId)) {
      return first.to_user_name || first.to_user?.name;
    }
    return first.from_user_name || first.from_user?.name;
  }, [reminders, myId]);

  const subtitleName = React.useMemo(() => {
    if (isFriendConversation) {
      return (
        otherMember?.name ||
        friendName ||
        searchParams.friendName ||
        reminderFriendName ||
        cleanedDisplayTitle ||
        cleanedGroupName ||
        groupDetails?.name ||
        ''
      );
    }
    return groupDetails?.name || cleanedGroupName || cleanedDisplayTitle || groupName || '';
  }, [
    isFriendConversation,
    otherMember?.name,
    friendName,
    searchParams.friendName,
    reminderFriendName,
    cleanedDisplayTitle,
    cleanedGroupName,
    groupDetails?.name,
    groupName,
  ]);

  const handleNavigateToDetails = useCallback(() => {
    if (!targetGroupId) return;

    if (isFriendConversation) {
      router.push(
        routes.group.detail(targetGroupId, {
          groupType: 'FRIEND',
          friendId: resolvedFriendId,
          friendPhone: otherMember?.phone_number || groupDetails?.friend_phone || undefined,
        })
      );
    } else {
      router.push(
        routes.group.detail(targetGroupId, {
          groupType: groupDetails?.group_type,
        })
      );
    }
  }, [
    targetGroupId,
    isFriendConversation,
    resolvedFriendId,
    otherMember?.phone_number,
    groupDetails?.friend_phone,
    groupDetails?.group_type,
    router,
  ]);

  return (
    <ScreenContainer>
      <Header
        variant="navigation"
        title="Reminders"
        subtitle={subtitleName || undefined}
        onSubtitlePress={targetGroupId ? handleNavigateToDetails : undefined}
        onBackPress={() => {
          if (router.canGoBack()) {
            router.back();
          } else {
            router.replace(routes.tabs.home);
          }
        }}
        showBackButton={true}
        rightActions={
          <Button
            label="New"
            onPress={() => createReminderSheetRef.current?.present()}
            variant="primary"
            className="border-primary/30 h-8 min-h-0 rounded-full border px-3"
            labelClassName="text-white font-bold text-xs"
            icon={<Ionicons name="add" size={16} color="white" />}
          />
        }
      />
      <View className="bg-card flex-1">
        {isLoading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color={themeColors.primary} />
          </View>
        ) : isError ? (
          <AppContainer className="flex-1 pt-4">
            <EmptyState
              title="Failed to Load Reminders"
              description="Something went wrong while fetching debt reminders."
              icon="alert-circle-outline"
              actionLabel="Retry"
              onAction={() => refetch()}
              type="error"
              buttonVariant="primary"
              className="my-4"
            />
          </AppContainer>
        ) : reminders.length === 0 ? (
          <AppContainer className="flex-1 pt-4">
            <EmptyState
              title="No Reminders Set"
              description="Create a debt reminder to notify members about pending dues."
              icon="notifications-off-outline"
              actionLabel="Create Reminder"
              onAction={() => createReminderSheetRef.current?.present()}
              buttonVariant="primary"
              className="my-4"
            />
          </AppContainer>
        ) : (
          <SafeFlashList
            data={reminders}
            keyExtractor={reminderKeyExtractor}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={normalScrollStyle}
            ListHeaderComponent={
              <SettingsSectionHeader title={`Reminders (${reminders.length})`} />
            }
            refreshControl={
              <RefreshControl
                refreshing={isRefetching}
                onRefresh={refetch}
                colors={[themeColors.primary]}
                tintColor={themeColors.primary}
              />
            }
            renderItem={renderReminder}
            onEndReached={handleLoadMore}
            onEndReachedThreshold={0.5}
            ListFooterComponent={
              isFetchingNextPage ? (
                <View className="py-4">
                  <ActivityIndicator size="small" color={themeColors.primary} />
                </View>
              ) : null
            }
          />
        )}

        {/* Mark As Done Modal */}
        <MarkAsDoneModal
          visible={!!activeReminderToMark}
          onClose={() => setActiveReminderToMark(null)}
          reminder={activeReminderToMark}
          onMarkOnly={handleMarkOnly}
          onMarkAndAddTransaction={handleMarkAndAddTransaction}
        />

        {/* Create Debt Reminder Sheet */}
        <CreateDebtReminderSheet
          sheetRef={createReminderSheetRef}
          groupId={groupId}
          members={memberOptions}
          onSuccess={refetch}
        />
      </View>
    </ScreenContainer>
  );
};
