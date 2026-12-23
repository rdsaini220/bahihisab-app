import React, { useState } from 'react';
import { View, ActivityIndicator, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { BottomSheetModal, BottomSheetFlatList } from '@gorhom/bottom-sheet';
import { AppBottomSheet } from '@/components/primitives/bottom-sheet/AppBottomSheet';
import { Text } from '@/components/ui/atoms/Text';
import { Button } from '@/components/ui/atoms/Button';
import { EmptyState } from '@/components/feedback/EmptyState';
import { useAppDialog } from '@/core/alert-dialog/useAppDialogStore';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '@/core/store/auth.store';
import {
  useGroupDebtReminders,
  useUpdateDebtReminder,
  useDeleteDebtReminder,
} from '../hooks/useDebtReminders';
import { ReminderStatus, DebtReminder } from '../types/debtReminder.types';
import { toast } from '@/components/primitives/toast/toast';
import { useAppQClient } from '@/core/hooks/useAppQClient';
import { DEBT_REMINDERS_QUERY_KEYS } from '../hooks/useDebtReminders';
import { useTheme } from '@/core/hooks/useTheme';
import { DebtReminderCard } from './DebtReminderCard';
import { routes } from '@/core/navigation/routes';

import { MarkAsDoneModal } from './MarkAsDoneModal';

interface GroupRemindersSheetProps {
  sheetRef: React.RefObject<BottomSheetModal | null>;
  groupId: string;
  groupName?: string;
  displayTitle?: string;
  onOpenCreate?: () => void;
}

export const GroupRemindersSheet: React.FC<GroupRemindersSheetProps> = ({
  sheetRef,
  groupId,
  groupName,
  displayTitle,
  onOpenCreate,
}) => {
  const { colors: themeColors } = useTheme();
  const myId = useAuthStore((state) => state.user?.id);

  const sheetTitle = displayTitle || (groupName ? `${groupName} Reminders` : 'Group Reminders');

  const {
    data,
    isLoading,
    isError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useGroupDebtReminders(groupId);

  const updateMutation = useUpdateDebtReminder();
  const deleteMutation = useDeleteDebtReminder();
  const { confirm } = useAppDialog();
  const { updateCache } = useAppQClient();
  
  // State for Custom Mark As Done Modal
  const [activeReminderToMark, setActiveReminderToMark] = useState<DebtReminder | null>(null);

  const reminders = data?.pages.flatMap((page) => {
    if (Array.isArray(page.data)) return page.data;
    if (page.data && typeof page.data === 'object' && 'items' in page.data) return (page.data as any).items;
    return [];
  }) || [];


  const router = useRouter();

  const handleMarkOnly = async (reminder: DebtReminder) => {
    setActiveReminderToMark(null);
    try {
      await updateMutation.mutateAsync({
        reminderId: reminder.id,
        status: 'PAID',
        settled_amount: reminder.amount,
      }, {
        onSuccess: (updatedReminder) => {
          toast.success(`Reminder marked as PAID`);
          
          updateCache({
            type: 'update',
            queryKey: DEBT_REMINDERS_QUERY_KEYS.group(groupId),
            data: updatedReminder || { ...reminder, status: 'PAID', settled_amount: reminder.amount },
            isInfinite: true,
          });
          
          updateCache({
            type: 'update',
            queryKey: DEBT_REMINDERS_QUERY_KEYS.upcoming(15),
            data: updatedReminder || { ...reminder, status: 'PAID', settled_amount: reminder.amount },
            isInfinite: false,
          });
        }
      });
    } catch (err: unknown) {
      toast.error('Failed to update reminder status');
    }
  };

  const handleMarkAndAddTransaction = (reminder: DebtReminder) => {
    setActiveReminderToMark(null);
    sheetRef.current?.dismiss();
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

  const handleDelete = async (reminderId: string) => {
    try {
      await deleteMutation.mutateAsync(reminderId);
      toast.success('Reminder deleted');
    } catch (err: unknown) {
      toast.error('Failed to delete reminder');
    }
  };

  const confirmMarkStatus = (reminder: DebtReminder) => {
    setActiveReminderToMark(reminder);
  };

  const confirmDelete = (reminderId: string) => {
    confirm({
      title: 'Delete Reminder',
      description: 'Are you sure you want to delete this debt reminder?',
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: async () => {
        await handleDelete(reminderId);
      },
    });
  };

  const getStatusBadge = (status: ReminderStatus) => {
    switch (status) {
      case 'PAID':
        return {
          bg: 'bg-emerald-500/10 border-emerald-500/30',
          text: 'text-emerald-500',
          label: 'PAID',
        };
      case 'OVERDUE':
        return {
          bg: 'bg-rose-500/10 border-rose-500/30',
          text: 'text-rose-500',
          label: 'OVERDUE',
        };
      default:
        return {
          bg: 'bg-amber-500/10 border-amber-500/30',
          text: 'text-amber-500',
          label: 'PENDING',
        };
    }
  };

  return (
    <AppBottomSheet
      sheetRef={sheetRef}
      snapPoints={['75%', '90%']}
      title={sheetTitle}
      disableBottomSheetView={true}
    >
      <View className="flex-1 mt-3">
        {/* Top Header Action */}
        {onOpenCreate && (
          <View className="flex-row justify-between items-center mb-4 px-1">
            <Text size="l2" variant="muted" className="font-semibold">
              All Active & Past Reminders
            </Text>
            <Button
              label="New Reminder"
              onPress={() => {
                sheetRef.current?.dismiss();
                onOpenCreate();
              }}
              variant="ghost"
              className="h-8 px-3 rounded-full bg-primary/10 border border-primary/20 min-h-0"
              labelClassName="text-primary font-bold text-xs"
              icon={<Ionicons name="add-circle" size={16} color={themeColors.primary} />}
            />
          </View>
        )}

        {isLoading ? (
          <View className="flex-1 justify-center items-center py-10">
            <ActivityIndicator size="large" color={themeColors.primary} />
          </View>
        ) : isError ? (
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
        ) : reminders.length === 0 ? (
          <EmptyState
            title="No Reminders Set"
            description="Create a debt reminder to notify members about pending dues."
            icon="notifications-off-outline"
            actionLabel={onOpenCreate ? 'Create Reminder' : undefined}
            onAction={
              onOpenCreate
                ? () => {
                  sheetRef.current?.dismiss();
                  onOpenCreate();
                }
                : undefined
            }
            buttonVariant="primary"
            className="my-4"
          />
        ) : (
          <BottomSheetFlatList
            data={reminders}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 40 }}
            renderItem={({ item }) => (
              <DebtReminderCard
                item={item}
                myId={myId}
                onMarkStatus={confirmMarkStatus}
                onDelete={confirmDelete}
              />
            )}
            onEndReached={() => {
              if (!isFetchingNextPage && hasNextPage) {
                fetchNextPage();
              }
            }}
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

        {/* Custom Mark as Paid Modal */}
        <MarkAsDoneModal
          visible={!!activeReminderToMark}
          onClose={() => setActiveReminderToMark(null)}
          reminder={activeReminderToMark}
          onMarkOnly={handleMarkOnly}
          onMarkAndAddTransaction={handleMarkAndAddTransaction}
        />
      </View>
    </AppBottomSheet>
  );
};
