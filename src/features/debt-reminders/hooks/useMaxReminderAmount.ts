import { useMemo } from 'react';
import { useGroupDebtReminders } from './useDebtReminders';

interface UseMaxReminderAmountParams {
  groupId?: string;
  myId?: string;
  selectedMemberId?: string;
  memberNetBalance: number;
}

export const useMaxReminderAmount = ({
  groupId,
  myId,
  selectedMemberId,
  memberNetBalance,
}: UseMaxReminderAmountParams) => {
  const targetGroupId = groupId || '';
  const { data: remindersData } = useGroupDebtReminders(targetGroupId, !!targetGroupId);

  const existingReminders = useMemo(() => {
    return (
      remindersData?.pages.flatMap((page) => {
        if (Array.isArray(page.data)) return page.data;
        if (page.data && typeof page.data === 'object' && 'items' in page.data) return (page.data as any).items;
        return [];
      }) || []
    );
  }, [remindersData]);

  const pendingRemindersAmount = useMemo(() => {
    if (!myId || !selectedMemberId) return 0;

    return existingReminders.reduce((sum, reminder) => {
      if (reminder.status === 'PENDING') {
        const isBetweenUs =
          (reminder.from_user_id === myId && reminder.to_user_id === selectedMemberId) ||
          (reminder.from_user_id === selectedMemberId && reminder.to_user_id === myId);

        if (isBetweenUs) {
          return sum + Number(reminder.amount);
        }
      }
      return sum;
    }, 0);
  }, [existingReminders, myId, selectedMemberId]);

  const isDirectionLocked = memberNetBalance !== 0;
  const maxAllowedAmount =
    memberNetBalance !== 0
      ? Math.abs(memberNetBalance)
      : undefined;

  return {
    maxAllowedAmount,
    pendingRemindersAmount,
    isDirectionLocked,
  };
};
