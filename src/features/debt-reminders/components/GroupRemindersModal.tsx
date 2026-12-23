import { AppFlashList } from '@/components/ui/organisms/AppFlashList';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import React, { useState, useCallback } from 'react';
import { Modal, View, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { FlashListProps } from '@shopify/flash-list';
import { Ionicons } from '@expo/vector-icons';
import { Header } from '@/components/ui/organisms/Header';
import { Button } from '@/components/ui/atoms/Button';
import { EmptyState } from '@/components/feedback/EmptyState';
import { useAppDialog } from '@/core/alert-dialog/useAppDialogStore';
import { useAuthStore } from '@/core/store/auth.store';
import {
  DEBT_REMINDERS_QUERY_KEYS,
  useGroupDebtReminders,
  useUpdateDebtReminder,
  useDeleteDebtReminder,
} from '../hooks/useDebtReminders';
import { DebtReminder } from '../types/debtReminder.types';
import { toast } from '@/components/primitives/toast/toast';
import { useTheme } from '@/core/hooks/useTheme';
import { useAppQClient } from '@/core/hooks/useAppQClient';
import { DebtReminderCard } from './DebtReminderCard';
import { routes } from '@/core/navigation/routes';

import { MarkAsDoneModal } from './MarkAsDoneModal';

const reminderKeyExtractor = (item: DebtReminder) => item.id;

type SafeFlashListProps<T> = FlashListProps<T>;
const SafeFlashList = AppFlashList as unknown as React.ComponentType<
  SafeFlashListProps<DebtReminder>
>;

interface GroupRemindersModalProps {
  visible: boolean;
  onClose: () => void;
  groupId: string;
  groupName?: string;
  displayTitle?: string;
  onOpenCreate?: () => void;
}

export const GroupRemindersModal: React.FC<GroupRemindersModalProps> = ({
  visible,
  onClose,
  groupId,
  groupName,
  displayTitle,
  onOpenCreate,
}) => {
  const { normalScrollStyle } = useSafeAreaPadding();
  const { colors: themeColors, isDark } = useTheme();
  const myId = useAuthStore((state) => state.user?.id);

  const { data, isLoading, isError, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useGroupDebtReminders(groupId, visible);

  const updateMutation = useUpdateDebtReminder();
  const deleteMutation = useDeleteDebtReminder();
  const { confirm } = useAppDialog();
  const { updateCache } = useAppQClient();

  // State for Custom Mark As Done Modal
  const [activeReminderToMark, setActiveReminderToMark] = useState<DebtReminder | null>(null);

  const reminders =
    data?.pages.flatMap((page) => {
      if (Array.isArray(page.data)) return page.data;
      if (page.data && typeof page.data === 'object' && 'items' in page.data)
        return (page.data as any).items;
      return [];
    }) || [];

  const router = useRouter();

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
            toast.success(`Reminder marked as PAID`);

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
    onClose();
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
    ({ item }: { item: DebtReminder }) => (
      <DebtReminderCard
        item={item}
        myId={myId}
        onMarkStatus={confirmMarkStatus}
        onDelete={confirmDelete}
      />
    ),
    [myId, confirmMarkStatus, confirmDelete]
  );
  const handleLoadMore = useCallback(() => {
    if (!isFetchingNextPage && hasNextPage) void fetchNextPage();
  }, [isFetchingNextPage, hasNextPage, fetchNextPage]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: isDark ? '#121212' : '#F9FAFB' }}>
        {/* Global Navigation Header with Safe Area support */}
        <Header
          variant="navigation"
          title="Reminders"
          subtitle={
            (displayTitle ? displayTitle.replace(/\s+Reminders$/i, '').trim() : groupName) ||
            undefined
          }
          onBackPress={onClose}
          showBackButton={true}
          rightActions={
            onOpenCreate && reminders.length > 0 ? (
              <Button
                label="New"
                onPress={() => {
                  onClose();
                  onOpenCreate();
                }}
                variant="primary"
                className="border-primary/30 h-8 min-h-0 rounded-full border px-3"
                labelClassName="text-white font-bold text-xs"
                icon={<Ionicons name="add" size={16} color="white" />}
              />
            ) : null
          }
        />

        {/* Content Area */}
        <View className="flex-1 px-4 pt-4">
          {isLoading ? (
            <View className="flex-1 items-center justify-center">
              <ActivityIndicator size="large" color={themeColors.primary} />
            </View>
          ) : isError ? (
            <View className="flex-1 pt-12">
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
            </View>
          ) : reminders.length === 0 ? (
            <View className="flex-1 pt-12">
              <EmptyState
                title="No Reminders Set"
                description="Create a debt reminder to notify members about pending dues."
                icon="notifications-off-outline"
                actionLabel={onOpenCreate ? 'Create Reminder' : undefined}
                onAction={
                  onOpenCreate
                    ? () => {
                        onClose();
                        onOpenCreate();
                      }
                    : undefined
                }
                buttonVariant="primary"
                className="my-4"
              />
            </View>
          ) : (
            <SafeFlashList
              data={reminders}
              keyExtractor={reminderKeyExtractor}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={normalScrollStyle}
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
        </View>

        {/* Custom Mark as Paid Modal */}
        <MarkAsDoneModal
          visible={!!activeReminderToMark}
          onClose={() => setActiveReminderToMark(null)}
          reminder={activeReminderToMark}
          onMarkOnly={handleMarkOnly}
          onMarkAndAddTransaction={handleMarkAndAddTransaction}
        />
      </View>
    </Modal>
  );
};
