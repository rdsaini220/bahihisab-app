import React, { useMemo, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Text } from '@/components/ui/atoms/Text';
import { AppPressable } from '@/components/ui/atoms/AppPressable';
import { StatusPill } from '@/components/ui/atoms/StatusPill';
import { EmptyState } from '@/components/feedback/EmptyState';
import { useAppDialog } from '@/core/alert-dialog/useAppDialogStore';
import { useAuthStore } from '@/core/store/auth.store';
import {
  useUpcomingDebtReminders,
  useUpdateDebtReminder,
  useDeleteDebtReminder,
  DEBT_REMINDERS_QUERY_KEYS,
} from '../hooks/useDebtReminders';
import { useTheme } from '@/core/hooks/useTheme';
import { toast } from '@/components/primitives/toast/toast';
import { useAppQClient } from '@/core/hooks/useAppQClient';
import { DebtReminderCard } from './DebtReminderCard';
import { DebtReminder } from '../types/debtReminder.types';
import { MarkAsDoneModal } from './MarkAsDoneModal';
import { routes } from '@/core/navigation/routes';

const MAX_HOME_REMINDERS = 4;

export const UpcomingRemindersWidget: React.FC = () => {
  const { colors: themeColors } = useTheme();
  const myId = useAuthStore((state) => state.user?.id);
  // Rolling 45-day Home window: past 30 days overdue/pending + next 15 days upcoming
  const { data: upcomingReminders = [], isLoading } = useUpcomingDebtReminders(
    15,
    'PENDING',
    true,
    30,
    true,
    'ALL'
  );
  const updateMutation = useUpdateDebtReminder();
  const deleteMutation = useDeleteDebtReminder();
  const { updateCache } = useAppQClient();
  const { confirm } = useAppDialog();

  const [activeReminderToMark, setActiveReminderToMark] = useState<DebtReminder | null>(null);

  const router = useRouter();

  const homeQueryKey = DEBT_REMINDERS_QUERY_KEYS.upcoming(15, 'PENDING', 30, true, 'ALL');

  const overdueCount = useMemo(
    () => upcomingReminders.filter((r) => r.status === 'OVERDUE' || r.is_overdue).length,
    [upcomingReminders]
  );

  const visibleReminders = useMemo(
    () => upcomingReminders.slice(0, MAX_HOME_REMINDERS),
    [upcomingReminders]
  );
  const remainingCount = Math.max(0, upcomingReminders.length - visibleReminders.length);

  const handleViewAll = () => {
    router.push(routes.reminders.all);
  };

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
            toast.success('Reminder marked as paid');

            updateCache({
              type: 'update',
              queryKey: homeQueryKey,
              data: updatedReminder || {
                ...reminder,
                status: 'PAID',
                is_overdue: false,
                settled_amount: reminder.amount,
              },
              isInfinite: false,
            });

            const targetId = reminder.group_id;
            if (targetId) {
              updateCache({
                type: 'update',
                queryKey: DEBT_REMINDERS_QUERY_KEYS.group(targetId),
                data: updatedReminder || {
                  ...reminder,
                  status: 'PAID',
                  is_overdue: false,
                  settled_amount: reminder.amount,
                },
                isInfinite: true,
              });
            }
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

  const confirmMarkStatus = (reminder: DebtReminder) => {
    setActiveReminderToMark(reminder);
  };

  const handleDeleteReminder = (reminderId: string) => {
    confirm({
      title: 'Delete Reminder',
      description: 'Are you sure you want to delete this debt reminder?',
      confirmLabel: 'Delete',
      cancelLabel: 'Cancel',
      destructive: true,
      onConfirm: async () => {
        try {
          await deleteMutation.mutateAsync(reminderId, {
            onSuccess: () => {
              toast.success('Reminder deleted successfully');
              updateCache({
                type: 'delete',
                queryKey: homeQueryKey,
                data: reminderId,
                isInfinite: false,
              });
            },
          });
        } catch {
          toast.error('Failed to delete reminder');
        }
      },
    });
  };

  return (
    <View className="mb-6">
      {/* Section Header */}
      <View className="mb-2.5 flex-row items-center justify-between px-0.5">
        <View className="flex-row items-center gap-x-2">
          <View
            className={
              overdueCount > 0 ? 'bg-expense h-2 w-2 rounded-full' : 'bg-loan h-2 w-2 rounded-full'
            }
          />
          <Text size="l2" variant="muted" className="font-bold tracking-widest uppercase">
            Reminders
          </Text>
          {overdueCount > 0 && (
            <StatusPill label={`${overdueCount} overdue`} tone="expense" size="xs" />
          )}
        </View>

        <AppPressable
          onPress={handleViewAll}
          hitSlop={8}
          className="flex-row items-center gap-x-0.5 py-0.5">
          <Text size="l1" className="text-primary font-semibold">
            View All
          </Text>
          <Ionicons name="chevron-forward" size={14} color={themeColors.primary} />
        </AppPressable>
      </View>

      {/* Content Area */}
      {isLoading ? (
        <View className="border-border/60 bg-card/40 min-h-28 items-center justify-center rounded-lg border border-dashed p-6">
          <ActivityIndicator size="small" color={themeColors.primary} />
        </View>
      ) : upcomingReminders.length === 0 ? (
        <EmptyState
          title="No Active Reminders"
          description="Nothing overdue in the past 30 days or due in the next 15 days across your groups and friends."
          icon="notifications-off-outline"
          actionLabel="View All Reminders"
          onAction={handleViewAll}
          buttonVariant="outline"
          className="min-h-40 py-5"
        />
      ) : (
        <View className="flex-col">
          {visibleReminders.map((item) => (
            <DebtReminderCard
              key={item.id}
              item={item}
              myId={myId}
              onMarkStatus={confirmMarkStatus}
              onDelete={handleDeleteReminder}
              onCardPress={(grpId, grpName, displayTitle, meta) => {
                router.push(
                  routes.group.reminders(grpId, {
                    groupName: grpName || undefined,
                    displayTitle: displayTitle || undefined,
                    friendName: meta?.friendName || undefined,
                    friendId: meta?.friendId || undefined,
                  })
                );
              }}
            />
          ))}

          {remainingCount > 0 && (
            <AppPressable
              onPress={handleViewAll}
              className="border-border bg-card mt-0.5 flex-row items-center justify-center gap-x-1.5 rounded-lg border py-2.5">
              <Text size="l1" className="text-primary font-semibold">
                See {remainingCount} more reminder{remainingCount === 1 ? '' : 's'}
              </Text>
              <Ionicons name="arrow-forward" size={14} color={themeColors.primary} />
            </AppPressable>
          )}
        </View>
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
  );
};
