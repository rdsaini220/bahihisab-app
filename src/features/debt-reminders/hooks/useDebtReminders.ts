import { InfiniteData, QueryClient, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useAppQuery, useAppMutation, useAppInfiniteQuery } from '@/core/hooks/useAppQuery';
import { updateQueryCache } from '@/core/hooks/useAppQClient';
import { queryKeys } from '@/core/constants/queryKeys';
import { FriendItem } from '@/features/friends/types';
import {
  DebtReminder,
  DebtReminderCreatePayload,
  DebtReminderListFilters,
  DebtReminderSummary,
  DebtReminderUpdatePayload,
  ReminderDirection,
} from '../types/debtReminder.types';

export const DEBT_REMINDERS_QUERY_KEYS = {
  all: ['debt-reminders'] as const,
  list: (filters?: Omit<DebtReminderListFilters, 'enabled'>) =>
    ['debt-reminders', 'list', filters ?? {}] as const,
  summary: (groupId?: string) => ['debt-reminders', 'summary', groupId ?? 'all'] as const,
  group: (groupId: string, status?: string) =>
    ['debt-reminders', 'group', groupId, status] as const,
  upcoming: (
    days?: number,
    status?: string,
    pastDays = 30,
    includeOverdue = true,
    direction: ReminderDirection = 'ALL'
  ) => ['debt-reminders', 'upcoming', days, status, pastDays, includeOverdue, direction] as const,
};

type ReminderPageShape =
  DebtReminder[] | { data?: DebtReminder[]; items?: DebtReminder[]; meta?: unknown };

function mapReminderPageItems(
  page: ReminderPageShape,
  mapper: (items: DebtReminder[]) => DebtReminder[]
): ReminderPageShape {
  if (Array.isArray(page)) {
    return mapper(page);
  }
  if (page && typeof page === 'object') {
    if (Array.isArray(page.data)) {
      return { ...page, data: mapper(page.data) };
    }
    if (Array.isArray(page.items)) {
      return { ...page, items: mapper(page.items) };
    }
  }
  return page;
}

function isInfiniteReminderCache(oldData: unknown): oldData is InfiniteData<ReminderPageShape> {
  return Boolean(
    oldData &&
    typeof oldData === 'object' &&
    'pages' in oldData &&
    Array.isArray((oldData as InfiniteData<ReminderPageShape>).pages)
  );
}

/**
 * Optimistically patches EVERY cached reminder list/upcoming/group query across the app
 * AND triggers a full refetch (active + inactive) so AllRemindersScreen, Home widget,
 * and GroupRemindersScreen always stay in sync after add / update / delete.
 */
function syncAllReminderCaches(
  queryClient: QueryClient,
  action:
    | { type: 'add'; reminder: DebtReminder }
    | { type: 'update'; reminderId: string; patch: Partial<DebtReminder> }
    | { type: 'delete'; reminderId: string }
) {
  const transformItems = (items: DebtReminder[], queryScope?: string): DebtReminder[] => {
    if (action.type === 'add') {
      if (items.some((item) => item.id === action.reminder.id)) return items;
      return [action.reminder, ...items];
    }
    if (action.type === 'update') {
      const nextStatus = action.patch.status;
      // If a reminder was marked PAID inside a PENDING/upcoming feed, remove it from PENDING-only Home cache
      if (queryScope === 'upcoming' && nextStatus === 'PAID') {
        return items.filter((item) => item.id !== action.reminderId);
      }
      return items.map((item) =>
        item.id === action.reminderId
          ? {
              ...item,
              ...action.patch,
              is_overdue:
                nextStatus === 'PAID' ? false : (action.patch.is_overdue ?? item.is_overdue),
            }
          : item
      );
    }
    return items.filter((item) => item.id !== action.reminderId);
  };

  queryClient.setQueriesData<unknown>(
    { queryKey: DEBT_REMINDERS_QUERY_KEYS.all },
    (oldData: unknown) => {
      if (!oldData) return oldData;

      // Summary objects do not hold arrays — leave for invalidateQueries refetch
      if (
        typeof oldData === 'object' &&
        !Array.isArray(oldData) &&
        !isInfiniteReminderCache(oldData) &&
        'pending_count' in oldData
      ) {
        return oldData;
      }

      if (isInfiniteReminderCache(oldData)) {
        return {
          ...oldData,
          pages: oldData.pages.map((page, index) => {
            if (action.type === 'add' && index > 0) return page;
            return mapReminderPageItems(page, (items) => transformItems(items));
          }),
        };
      }

      if (Array.isArray(oldData)) {
        return transformItems(oldData as DebtReminder[], 'upcoming');
      }

      return mapReminderPageItems(oldData as ReminderPageShape, (items) =>
        transformItems(items, 'upcoming')
      );
    }
  );

  void queryClient.invalidateQueries({
    queryKey: DEBT_REMINDERS_QUERY_KEYS.all,
    refetchType: 'active',
  });
  void queryClient.invalidateQueries({
    queryKey: queryKeys.dashboard,
    refetchType: 'active',
  });
}

// 1. Fetch paginated all debt reminders (dedicated AllRemindersScreen)
export const useAllDebtReminders = (filters: DebtReminderListFilters = {}) => {
  const {
    status,
    direction = 'ALL',
    groupId,
    includeOverdue = true,
    upcomingOnly = false,
    month,
    year,
    enabled = true,
  } = filters;

  const params: Record<string, string | number | boolean> = {
    include_overdue: includeOverdue,
  };
  if (status) params.status = status;
  if (direction && direction !== 'ALL') params.direction = direction;
  if (groupId) params.group_id = groupId;
  if (upcomingOnly) params.upcoming_only = true;
  if (month) params.month = month;
  if (year) params.year = year;

  return useAppInfiniteQuery<DebtReminder[]>({
    queryKey: DEBT_REMINDERS_QUERY_KEYS.list({
      status,
      direction,
      groupId,
      includeOverdue,
      upcomingOnly,
      month,
      year,
    }),
    endpoint: '/debt-reminders',
    limit: 20,
    apiOptions: { params },
    policy: 'list',
    queryOptions: { enabled },
  });
};

// 2. Fetch reminder summary counts and totals
export const useDebtReminderSummary = (groupId?: string, enabled = true) => {
  const endpoint = groupId
    ? `/debt-reminders/summary?group_id=${encodeURIComponent(groupId)}`
    : '/debt-reminders/summary';

  return useAppQuery<DebtReminderSummary>({
    queryKey: DEBT_REMINDERS_QUERY_KEYS.summary(groupId),
    endpoint,
    policy: 'list',
    queryOptions: { enabled },
  });
};

// 2b. Fetch friends list cleanly without triggering contacts permission prompts
export const useMyReminderFriends = (enabled = true) => {
  const { data, isLoading, refetch } = useAppQuery<FriendItem[]>({
    queryKey: queryKeys.myFriends,
    endpoint: '/groups/my-friends',
    policy: 'list',
    queryOptions: { enabled },
  });

  const friendsList = useMemo(() => (Array.isArray(data) ? data : []), [data]);

  return { friendsList, isLoading, refetch };
};

// 3. Fetch group debt reminders
export const useGroupDebtReminders = (groupId: string, enabled = true, status?: string) => {
  const queryParam = status ? `?status=${status}` : '';
  return useAppInfiniteQuery<DebtReminder[]>({
    queryKey: DEBT_REMINDERS_QUERY_KEYS.group(groupId, status),
    endpoint: `/debt-reminders/group/${groupId}${queryParam}`,
    policy: 'list',
    queryOptions: { enabled: enabled && Boolean(groupId) },
  });
};

// 4. Fetch rolling 45-day debt reminders (-30 past overdue/pending + 15 upcoming) for Dashboard Widget
export const useUpcomingDebtReminders = (
  days = 15,
  status?: string,
  enabled = true,
  pastDays = 30,
  includeOverdue = true,
  direction: ReminderDirection = 'ALL'
) => {
  const params: Record<string, string | number | boolean> = {
    days,
    past_days: pastDays,
    include_overdue: includeOverdue,
  };
  if (status) params.status = status;
  if (direction && direction !== 'ALL') params.direction = direction;

  return useAppQuery<DebtReminder[]>({
    queryKey: DEBT_REMINDERS_QUERY_KEYS.upcoming(days, status, pastDays, includeOverdue, direction),
    endpoint: '/debt-reminders/upcoming',
    apiOptions: { params },
    policy: 'list',
    queryOptions: { enabled },
  });
};

// 5. Create debt reminder
export const useCreateDebtReminder = () => {
  const queryClient = useQueryClient();

  return useAppMutation<DebtReminder, DebtReminderCreatePayload>({
    endpoint: '/debt-reminders',
    method: 'POST',
    showErrorToast: true,
    mutationOptions: {
      onSuccess: (newReminder, variables) => {
        const targetId = variables.group_id;
        if (targetId && newReminder) {
          updateQueryCache(queryClient, {
            type: 'add',
            queryKey: DEBT_REMINDERS_QUERY_KEYS.group(targetId),
            data: newReminder,
            isInfinite: true,
          });
        }

        if (newReminder) {
          syncAllReminderCaches(queryClient, { type: 'add', reminder: newReminder });
        } else {
          void queryClient.invalidateQueries({
            queryKey: DEBT_REMINDERS_QUERY_KEYS.all,
            refetchType: 'active',
          });
        }

        if (targetId) {
          void queryClient.invalidateQueries({
            queryKey: queryKeys.group(targetId),
            refetchType: 'active',
          });
        }
        void queryClient.invalidateQueries({ queryKey: queryKeys.groups });
      },
    },
  });
};

// 6. Update debt reminder status / details
export const useUpdateDebtReminder = () => {
  const queryClient = useQueryClient();

  return useAppMutation<DebtReminder, { reminderId: string } & DebtReminderUpdatePayload>({
    endpoint: (variables) => `/debt-reminders/${variables.reminderId}`,
    method: 'PATCH',
    showErrorToast: true,
    mutationOptions: {
      onSuccess: (updatedReminder, variables) => {
        const patch: Partial<DebtReminder> = updatedReminder || {
          amount: variables.amount,
          settled_amount: variables.settled_amount,
          due_date: variables.due_date,
          reminder_date: variables.reminder_date,
          status: variables.status,
          notification_sent: variables.notification_sent,
        };
        syncAllReminderCaches(queryClient, {
          type: 'update',
          reminderId: variables.reminderId,
          patch,
        });
      },
    },
  });
};

// 7. Delete debt reminder
export const useDeleteDebtReminder = () => {
  const queryClient = useQueryClient();

  return useAppMutation<{ message: string }, string>({
    endpoint: (reminderId) => `/debt-reminders/${reminderId}`,
    method: 'DELETE',
    showErrorToast: true,
    mutationOptions: {
      onSuccess: (_result, reminderId) => {
        syncAllReminderCaches(queryClient, {
          type: 'delete',
          reminderId,
        });
      },
    },
  });
};
