import { NotificationItem, NotificationMetadata, NotificationType } from '@/types/notifications';
import { useAuthStore } from '@/core/store/auth.store';
import { TRANSACTION_ICONS } from '@/core/constants/ledgerConfig';
import { colors, financeColors } from '@/core/theme/colors';
import { formatCurrency } from '@/utils/currency';

export type TxType = 'EXPENSE' | 'INCOME' | 'INVESTMENT' | 'LOAN' | 'OTHER';

export type ActivityCategoryFilter =
  'ALL' | 'UNREAD' | 'TRANSACTIONS' | 'MEMBERS' | 'REMINDERS' | 'UPDATES';

export interface NotificationMetadataParsed {
  transaction_type?: string;
  paid_by_id?: string;
  paid_to_id?: string;
  new_amount?: number;
  amount?: number;
  currency?: string;
  notification_type?: string;
  paid_by?: string | { id: string; name: string };
  paid_to?: string | { id: string; name: string };
  broadcast?: boolean;
  version?: string;
  action_url?: string;
  target_route?: string;
  group_id?: string;
  transaction_id?: string;
  entity_id?: string;
  member_id?: string;
  [key: string]: unknown;
}

const parsedMetaCache = new WeakMap<NotificationItem, NotificationMetadataParsed>();

function isNotificationItem(
  value: NotificationItem | NotificationMetadata
): value is NotificationItem {
  return typeof value === 'object' && value !== null && 'id' in value && 'metadata' in value;
}

/** Safely parses notification metadata once per immutable item object. */
export function parseNotificationMetadata(
  itemOrMeta: NotificationItem | NotificationMetadata | undefined
): NotificationMetadataParsed {
  if (!itemOrMeta) return {};
  const item = isNotificationItem(itemOrMeta) ? itemOrMeta : null;
  if (item) {
    const cached = parsedMetaCache.get(item);
    if (cached) return cached;
  }

  const raw = item ? item.metadata : itemOrMeta;
  let parsed: NotificationMetadataParsed = {};
  if (typeof raw === 'string') {
    try {
      const value = JSON.parse(raw) as unknown;
      if (value && typeof value === 'object') {
        parsed = value as NotificationMetadataParsed;
      }
    } catch {
      parsed = {};
    }
  } else if (raw && typeof raw === 'object') {
    parsed = raw as NotificationMetadataParsed;
  }

  if (item) {
    parsedMetaCache.set(item, parsed);
  }
  return parsed;
}

export interface NotifVisualConfig {
  icon: string;
  iconType?: string;
  iconBg: string;
  iconText: string;
  label: string;
  hexColor: string;
}

export const txTypeColorMap: Record<
  TxType,
  {
    icon: string;
    iconBg: string;
    iconText: string;
    amountText: string;
    hexColor: string;
  }
> = {
  EXPENSE: {
    icon: TRANSACTION_ICONS.EXPENSE,
    iconBg: 'bg-expense-soft',
    iconText: 'text-expense',
    amountText: 'text-expense',
    hexColor: financeColors.expense,
  },
  INCOME: {
    icon: TRANSACTION_ICONS.INCOME,
    iconBg: 'bg-income-soft',
    iconText: 'text-income',
    amountText: 'text-income',
    hexColor: financeColors.income,
  },
  INVESTMENT: {
    icon: TRANSACTION_ICONS.INVESTMENT,
    iconBg: 'bg-investment-soft',
    iconText: 'text-investment',
    amountText: 'text-investment',
    hexColor: financeColors.investment,
  },
  LOAN: {
    icon: TRANSACTION_ICONS.LOAN,
    iconBg: 'bg-loan-soft',
    iconText: 'text-loan',
    amountText: 'text-loan',
    hexColor: financeColors.loan,
  },
  OTHER: {
    icon: 'receipt-outline',
    iconBg: 'bg-muted',
    iconText: 'text-muted-foreground',
    amountText: 'text-muted-foreground',
    hexColor: colors.gray[500],
  },
};

const BASE_CONFIGS: Record<string, NotifVisualConfig> = {
  TRANSACTION_CREATED: {
    icon: TRANSACTION_ICONS.EXPENSE,
    iconBg: 'bg-expense-soft',
    iconText: 'text-expense',
    label: 'New Transaction',
    hexColor: financeColors.expense,
  },
  TRANSACTION_UPDATED: {
    icon: 'create-outline',
    iconBg: 'bg-investment-soft',
    iconText: 'text-investment',
    label: 'Updated',
    hexColor: financeColors.investment,
  },
  TRANSACTION_DELETED: {
    icon: 'trash-outline',
    iconBg: 'bg-expense-soft',
    iconText: 'text-expense',
    label: 'Deleted',
    hexColor: financeColors.expense,
  },
  SETTLEMENT_CREATED: {
    icon: 'handshake',
    iconType: 'MaterialCommunityIcons',
    iconBg: 'bg-settlement-soft',
    iconText: 'text-settlement',
    label: 'Settlement',
    hexColor: financeColors.settlement,
  },
  GROUP_CREATED: {
    icon: 'people-outline',
    iconBg: 'bg-primary-soft',
    iconText: 'text-primary',
    label: 'Group Created',
    hexColor: financeColors.income,
  },
  GROUP_UPDATED: {
    icon: 'settings-outline',
    iconBg: 'bg-muted',
    iconText: 'text-muted-foreground',
    label: 'Group Updated',
    hexColor: colors.gray[500],
  },
  GROUP_DELETED: {
    icon: 'trash-outline',
    iconBg: 'bg-expense-soft',
    iconText: 'text-expense',
    label: 'Group Deleted',
    hexColor: financeColors.expense,
  },
  MEMBER_ADDED: {
    icon: 'person-add-outline',
    iconBg: 'bg-income-soft',
    iconText: 'text-income',
    label: 'Member Added',
    hexColor: financeColors.income,
  },
  MEMBER_REMOVED: {
    icon: 'person-remove-outline',
    iconBg: 'bg-loan-soft',
    iconText: 'text-loan',
    label: 'Member Removed',
    hexColor: financeColors.loan,
  },
  BUDGET_EXCEEDED: {
    icon: 'warning-outline',
    iconBg: 'bg-expense-soft',
    iconText: 'text-expense',
    label: 'Budget Alert',
    hexColor: financeColors.expense,
  },
  PAYMENT_REMINDER: {
    icon: 'alarm-outline',
    iconBg: 'bg-loan-soft',
    iconText: 'text-loan',
    label: 'Reminder',
    hexColor: financeColors.loan,
  },
  SYSTEM_BROADCAST: {
    icon: 'megaphone-outline',
    iconType: 'Ionicons',
    iconBg: 'bg-group-soft',
    iconText: 'text-group',
    label: 'Announcement',
    hexColor: financeColors.stock,
  },
  APP_UPDATE: {
    icon: 'sparkles-outline',
    iconType: 'Ionicons',
    iconBg: 'bg-loan-soft',
    iconText: 'text-loan',
    label: 'Update',
    hexColor: financeColors.loan,
  },
  FEATURE_ANNOUNCEMENT: {
    icon: 'rocket-outline',
    iconType: 'Ionicons',
    iconBg: 'bg-group-soft',
    iconText: 'text-group',
    label: 'New Feature',
    hexColor: financeColors.group,
  },
  SYSTEM_ALERT: {
    icon: 'information-circle-outline',
    iconType: 'Ionicons',
    iconBg: 'bg-investment-soft',
    iconText: 'text-investment',
    label: 'Notice',
    hexColor: financeColors.investment,
  },
};

const SYSTEM_TYPES = new Set<NotificationType>([
  'SYSTEM_BROADCAST',
  'APP_UPDATE',
  'FEATURE_ANNOUNCEMENT',
  'SYSTEM_ALERT',
]);

const TRANSACTION_TYPES = new Set<NotificationType>([
  'TRANSACTION_CREATED',
  'TRANSACTION_UPDATED',
  'TRANSACTION_DELETED',
  'SETTLEMENT_CREATED',
]);

const MEMBER_GROUP_TYPES = new Set<NotificationType>([
  'GROUP_CREATED',
  'GROUP_UPDATED',
  'GROUP_DELETED',
  'MEMBER_ADDED',
  'MEMBER_REMOVED',
]);

export function isSystemNotification(
  notification: NotificationItem,
  meta: NotificationMetadataParsed = parseNotificationMetadata(notification)
): boolean {
  return SYSTEM_TYPES.has(notification.type) || Boolean(meta.broadcast);
}

export function matchesActivityCategory(
  notification: NotificationItem,
  category: ActivityCategoryFilter
): boolean {
  if (category === 'ALL') return true;
  if (category === 'UNREAD') return notification.read_at === null;
  if (category === 'TRANSACTIONS') return TRANSACTION_TYPES.has(notification.type);
  if (category === 'MEMBERS') return MEMBER_GROUP_TYPES.has(notification.type);
  if (category === 'REMINDERS') {
    return notification.type === 'PAYMENT_REMINDER' || notification.type === 'BUDGET_EXCEEDED';
  }
  return isSystemNotification(notification);
}

function extractPaidById(meta: NotificationMetadataParsed): string | undefined {
  if (meta.paid_by_id) return meta.paid_by_id;
  if (meta.paid_by && typeof meta.paid_by === 'object') return meta.paid_by.id;
  return undefined;
}

export function getNotifConfig(
  notification: NotificationItem,
  currentUserId?: string,
  parsedMeta?: NotificationMetadataParsed
): NotifVisualConfig {
  const base =
    BASE_CONFIGS[notification.type] ||
    BASE_CONFIGS.SYSTEM_BROADCAST ||
    BASE_CONFIGS.TRANSACTION_CREATED;
  const meta = parsedMeta ?? parseNotificationMetadata(notification);

  if (isSystemNotification(notification, meta)) {
    if (notification.type === 'APP_UPDATE' || meta.version) return BASE_CONFIGS.APP_UPDATE;
    if (notification.type === 'FEATURE_ANNOUNCEMENT') return BASE_CONFIGS.FEATURE_ANNOUNCEMENT;
    if (notification.type === 'SYSTEM_ALERT') return BASE_CONFIGS.SYSTEM_ALERT;
    return BASE_CONFIGS.SYSTEM_BROADCAST;
  }

  // Match TransactionFeedCard: settlements always use the semantic settlement teal icon/bg.
  if (notification.type === 'SETTLEMENT_CREATED' || meta.transaction_type === 'SETTLEMENT') {
    const paidById = extractPaidById(meta);
    if (currentUserId && paidById) {
      const isSender = paidById === currentUserId;
      return {
        ...BASE_CONFIGS.SETTLEMENT_CREATED,
        label: isSender ? 'Money Sent' : 'Money Received',
      };
    }
    return BASE_CONFIGS.SETTLEMENT_CREATED;
  }

  // Preserve distinct edit/delete icons instead of overwriting them with arrows.
  if (notification.type === 'TRANSACTION_DELETED') {
    return BASE_CONFIGS.TRANSACTION_DELETED;
  }
  if (notification.type === 'TRANSACTION_UPDATED') {
    const txType = meta.transaction_type as TxType | undefined;
    const txColors = txType ? (txTypeColorMap[txType] ?? txTypeColorMap.OTHER) : undefined;
    return {
      ...base,
      icon: 'create-outline',
      iconBg: txColors?.iconBg ?? base.iconBg,
      iconText: txColors?.iconText ?? base.iconText,
      hexColor: txColors?.hexColor ?? base.hexColor,
    };
  }

  if (notification.type === 'TRANSACTION_CREATED' && meta.transaction_type) {
    const txType = meta.transaction_type as TxType;
    const txColors = txTypeColorMap[txType] ?? txTypeColorMap.OTHER;
    return {
      ...base,
      icon: txColors.icon,
      iconBg: txColors.iconBg,
      iconText: txColors.iconText,
      hexColor: txColors.hexColor,
    };
  }

  return base;
}

export function getNotifAmount(
  metadata: NotificationMetadata,
  parsedMeta?: NotificationMetadataParsed
): string | null {
  const m = parsedMeta ?? parseNotificationMetadata(metadata);
  const amount = m.new_amount !== undefined ? m.new_amount : m.amount;
  if (typeof amount === 'number') {
    return formatCurrency(amount, typeof m.currency === 'string' ? m.currency : undefined);
  }
  return null;
}

export function getAmountTextColor(
  notification: NotificationItem,
  currentUserId?: string,
  parsedMeta?: NotificationMetadataParsed
): string {
  const m = parsedMeta ?? parseNotificationMetadata(notification);
  const txType = m.transaction_type;

  if (notification.type === 'TRANSACTION_DELETED') {
    return 'text-muted-foreground';
  }
  if (txType === 'EXPENSE') return 'text-expense';
  if (txType === 'INCOME') return 'text-income';
  if (txType === 'INVESTMENT') return 'text-investment';
  if (txType === 'LOAN') {
    const paidById = extractPaidById(m);
    if (currentUserId && paidById) {
      return paidById === currentUserId ? 'text-expense' : 'text-income';
    }
    return 'text-loan';
  }
  if (txType === 'SETTLEMENT' || notification.type === 'SETTLEMENT_CREATED') {
    const paidById = extractPaidById(m);
    if (currentUserId && paidById) {
      return paidById === currentUserId ? 'text-expense' : 'text-income';
    }
    return 'text-settlement';
  }
  return 'text-muted-foreground';
}

export function getNavTarget(
  notification: NotificationItem,
  currentUserId?: string
): string | null {
  if (!notification?.metadata) return null;
  const m = parseNotificationMetadata(notification);
  const grpId = m.group_id;
  const activeUserId = currentUserId || useAuthStore.getState().user?.id;

  switch (notification.type) {
    case 'PAYMENT_REMINDER':
      return grpId ? `/group/reminders?groupId=${encodeURIComponent(grpId)}` : '/reminders';
    case 'TRANSACTION_CREATED':
    case 'TRANSACTION_UPDATED':
    case 'SETTLEMENT_CREATED': {
      const txId = m.transaction_id || m.entity_id || null;
      if (txId) return `/transaction/${txId}`;
      return grpId ? `/group/${grpId}` : null;
    }
    case 'GROUP_DELETED':
      return '/group-friend?tab=groups';
    case 'MEMBER_REMOVED':
      if (m.member_id && activeUserId && m.member_id === activeUserId) {
        return '/group-friend?tab=groups';
      }
      return grpId ? `/group/${grpId}` : null;
    case 'GROUP_CREATED':
    case 'GROUP_UPDATED':
    case 'MEMBER_ADDED':
      return grpId ? `/group/${grpId}` : null;
    case 'SYSTEM_BROADCAST':
    case 'APP_UPDATE':
    case 'FEATURE_ANNOUNCEMENT':
    case 'SYSTEM_ALERT':
      return m.action_url || m.target_route || null;
    default:
      return null;
  }
}

export function isSameDay(d1: Date, d2: Date): boolean {
  return (
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate()
  );
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatTimeLabel(isoString: string): string {
  const date = new Date(isoString);
  const now = new Date();
  const timeStr = `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;

  if (isSameDay(date, now)) return timeStr;

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (isSameDay(date, yesterday)) return `Yesterday, ${timeStr}`;

  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear().toString().slice(-2)}, ${timeStr}`;
}

export function getNotificationGroup(
  isoString: string
): 'Today' | 'Yesterday' | 'This Week' | 'Older' {
  const date = new Date(isoString);
  const now = new Date();
  const dDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const dNow = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((dNow.getTime() - dDate.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return 'This Week';
  return 'Older';
}
