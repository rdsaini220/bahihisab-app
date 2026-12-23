import { QueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/core/constants/queryKeys';
import { invalidateOnTransaction } from '@/features/add-transaction/hooks/useInvalidateOnTransaction';
import { logger } from '@/core/lib/logger';

export type InvalidationEvent =
  | 'TRANSACTION_ADD'
  | 'TRANSACTION_UPDATE'
  | 'TRANSACTION_DELETE'
  | 'GROUP_CREATE'
  | 'GROUP_UPDATE'
  | 'GROUP_DELETE'
  | 'FRIEND_ADD'
  | 'FRIEND_UPDATE'
  | 'FRIEND_DELETE';

export interface InvalidationPayload {
  type?: InvalidationEvent | string;
  group_id?: string;
  group_type?: 'FRIEND' | 'SHARED' | string;
  friend_user_id?: string;
  transaction_id?: string;
  context_id?: string; // used for generic context like group_id or other entity
  [key: string]: any;
}

/**
 * 🚀 Centralized Cache Invalidator
 * Ye function FCM Background Notification, Foreground Notification, ya directly UI se bhi call kiya jaa sakta hai.
 * It uses exact query keys from your system to ensure perfect invalidation.
 */
export const processGlobalCacheInvalidation = (
  queryClient: QueryClient,
  data: InvalidationPayload
) => {
  // Normalize fields to support both camelCase and snake_case keys from FCM payload
  const eventType = data.type || data.eventType || data.transaction_type;
  const groupId = data.group_id || data.groupId || data.context_id;
  const groupType = data.group_type || data.groupType;
  const friendId = data.friend_user_id || data.friendUserId || data.friend_id || data.friendId;
  const transactionId = data.transaction_id || data.transactionId;

  // Normalize eventType to match switch cases (e.g. TRANSACTION_ADDED -> TRANSACTION_ADD)
  let normalizedEvent = String(eventType || '').toUpperCase().trim();
  if (normalizedEvent === 'TRANSACTION_ADDED') normalizedEvent = 'TRANSACTION_ADD';
  if (normalizedEvent === 'TRANSACTION_UPDATED') normalizedEvent = 'TRANSACTION_UPDATE';
  if (normalizedEvent === 'TRANSACTION_DELETED') normalizedEvent = 'TRANSACTION_DELETE';
  if (normalizedEvent === 'GROUP_CREATED') normalizedEvent = 'GROUP_CREATE';
  if (normalizedEvent === 'GROUP_UPDATED') normalizedEvent = 'GROUP_UPDATE';
  if (normalizedEvent === 'GROUP_DELETED') normalizedEvent = 'GROUP_DELETE';
  if (normalizedEvent === 'FRIEND_ADDED') normalizedEvent = 'FRIEND_ADD';
  if (normalizedEvent === 'FRIEND_UPDATED') normalizedEvent = 'FRIEND_UPDATE';
  if (normalizedEvent === 'FRIEND_DELETED') normalizedEvent = 'FRIEND_DELETE';
  if (
    normalizedEvent === 'IMPORT_SUCCESS' ||
    normalizedEvent === 'IMPORT_COMPLETED' ||
    normalizedEvent === 'DATA_IMPORT_SUCCESS' ||
    normalizedEvent === 'IMPORT_FINISHED' ||
    normalizedEvent === 'TRANSACTION_IMPORT'
  ) {
    normalizedEvent = 'IMPORT_SUCCESS';
  }

  logger.info(`[Cache Invalidator] Processing event: ${eventType} (Normalized: ${normalizedEvent})`, {
    groupId,
    groupType,
    friendId,
    transactionId,
  });

  // 🔔 Universal: Har important action pe Notification list to refresh honi hi chahiye
  queryClient.invalidateQueries({ queryKey: ['notifications'] });

  // 🔔 Universal: Invalidate all transaction queries (group, friend, personal)
  queryClient.invalidateQueries({ queryKey: ['transactions'] });

  switch (normalizedEvent) {
    case 'TRANSACTION_ADD':
    case 'TRANSACTION_UPDATE':
    case 'TRANSACTION_DELETE': {
      const actionMap: Record<string, 'add' | 'update' | 'delete'> = {
        'TRANSACTION_ADD': 'add',
        'TRANSACTION_UPDATE': 'update',
        'TRANSACTION_DELETE': 'delete',
      };

      invalidateOnTransaction(queryClient, {
        transaction: { id: transactionId || '' } as Parameters<typeof invalidateOnTransaction>[1]['transaction'],
        groupId: groupId || null,
        groupType: groupType || null,
        friendId: friendId || null,
        action: actionMap[normalizedEvent] || 'add',
      });
      break;
    }

    case 'IMPORT_SUCCESS': {
      // 📊 Data Import Complete via FCM Notification
      if (groupId) {
        queryClient.invalidateQueries({ queryKey: ['groupLedger', groupId] });
        queryClient.invalidateQueries({ queryKey: ['groupBalances', groupId] });
        queryClient.invalidateQueries({ queryKey: ['transactions', 'group', groupId] });
        queryClient.invalidateQueries({ queryKey: queryKeys.group(groupId) });
        queryClient.invalidateQueries({ queryKey: ['import-status', groupId] });
      }
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
      queryClient.invalidateQueries({ queryKey: queryKeys.groups });
      queryClient.invalidateQueries({ queryKey: queryKeys.myGroups });
      queryClient.invalidateQueries({ queryKey: ['friendLedger'] });
      break;
    }

    case 'GROUP_CREATE':
    case 'GROUP_UPDATE':
    case 'GROUP_DELETE':
      // Dashboard pe group count/balance update hota hai
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });

      // Group ke type ke hisaab se correct list update karo
      if (groupType === 'FRIEND') {
        queryClient.invalidateQueries({ queryKey: queryKeys.friendGroupsList });
        queryClient.invalidateQueries({ queryKey: queryKeys.friendsList });
        queryClient.invalidateQueries({ queryKey: queryKeys.myFriends });
      } else {
        queryClient.invalidateQueries({ queryKey: queryKeys.groups });
        queryClient.invalidateQueries({ queryKey: queryKeys.myGroups });
      }

      // Specific group clear
      if (groupId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.group(groupId) });
        queryClient.invalidateQueries({ queryKey: ['groupLedger', groupId] });
        queryClient.invalidateQueries({ queryKey: ['groupBalances', groupId] });
      }
      break;

    case 'FRIEND_ADD':
    case 'FRIEND_UPDATE':
    case 'FRIEND_DELETE':
      // Friends list update
      queryClient.invalidateQueries({ queryKey: queryKeys.friendsList });
      queryClient.invalidateQueries({ queryKey: queryKeys.myFriends });
      queryClient.invalidateQueries({ queryKey: queryKeys.friendGroupsList });

      // Dashboard balances might affect
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
      break;

    default:
      // Fallback: Agar proper event type nahi aaya lekin IDs aayi hain
      if (groupId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.group(groupId) });
        queryClient.invalidateQueries({ queryKey: ['groupLedger', groupId] });
        queryClient.invalidateQueries({ queryKey: ['groupBalances', groupId] });
        // Saari lists refresh kar do safely
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
        queryClient.invalidateQueries({ queryKey: queryKeys.groups });
        queryClient.invalidateQueries({ queryKey: queryKeys.friendsList });
      }
      break;
  }
};
