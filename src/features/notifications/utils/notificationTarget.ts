import { routes } from '@/core/navigation/routes';
import { useAuthStore } from '@/core/store/auth.store';

export type NotificationData = Record<string, unknown>;

function record(value: unknown): NotificationData {
  if (typeof value === 'string') {
    try {
      return record(JSON.parse(value));
    } catch {
      return {};
    }
  }
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as NotificationData)
    : {};
}

function id(value: unknown): string | undefined {
  if (typeof value !== 'string' && typeof value !== 'number') return undefined;
  const result = String(value).trim();
  return result && result !== 'null' && result !== 'undefined' ? result : undefined;
}

export function normalizeNotificationData(data?: NotificationData): NotificationData {
  const source = data || {};
  return { ...record(source.metadata), ...source };
}

export function getNotificationTarget(data?: NotificationData, currentUserId?: string) {
  const meta = normalizeNotificationData(data);
  const type = String(meta.notification_type || meta.type || '').toUpperCase();
  const isGroup = type.startsWith('GROUP_') || type.startsWith('MEMBER_');
  const isTransaction = type.startsWith('TRANSACTION_');
  const isSettlement = type.startsWith('SETTLEMENT');
  const isReminder = type.includes('REMINDER');
  const groupId = id(meta.group_id) || (isGroup ? id(meta.entity_id) : undefined);
  const transactionId = id(meta.transaction_id) || (isTransaction ? id(meta.entity_id) : undefined);
  const removedMemberId = id(meta.member_id);
  const activeUserId = currentUserId || useAuthStore.getState().user?.id;

  if (isReminder) {
    return groupId
      ? {
          route: routes.group.reminders(groupId),
          label: 'View Reminders',
          action: 'view_reminders',
        }
      : { route: routes.reminders.all, label: 'View Reminders', action: 'view_reminders' };
  }

  // Removed self or deleted entities must never open a group/detail screen that throws 403/404.
  if (
    type === 'GROUP_DELETED' ||
    type === 'GROUP_DELETE' ||
    (type === 'MEMBER_REMOVED' &&
      removedMemberId &&
      activeUserId &&
      removedMemberId === activeUserId)
  ) {
    return {
      route: routes.tabs.groupFriend({ tab: 'groups' }),
      label: 'View Groups',
      action: 'view_groups',
    };
  }
  if (isGroup && groupId) {
    return { route: routes.group.detail(groupId), label: 'View Group', action: 'view_group' };
  }
  if (transactionId && type !== 'TRANSACTION_DELETED' && type !== 'TRANSACTION_DELETE') {
    return {
      route: routes.transaction.detail(transactionId, groupId ? { groupId } : undefined),
      label: isSettlement ? 'View Settlement' : 'View Transaction',
      action: 'view_transaction',
    };
  }
  if (groupId) {
    return { route: routes.group.detail(groupId), label: 'View Group', action: 'view_group' };
  }
  if (isTransaction || isSettlement) {
    return {
      route: routes.transaction.all,
      label: 'View Transactions',
      action: 'view_transactions',
    };
  }
  return { route: routes.tabs.activity, label: 'View Activity', action: 'view_activity' };
}
