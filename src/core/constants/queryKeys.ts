import { AppVersionInfo } from '@/features/app-update/types';

/**
 * Standard Query Keys string constants
 */
export const QUERY_KEYS = {
  USER_PROFILE: 'user_profile',
  TRANSACTIONS: 'transactions',
  FRIENDS: 'friends',
  GROUPS: 'groups',
} as const;

/**
 * Large-Scale Query Key Factory.
 * Preserves 100% backward compatibility for existing code while adding structured sub-factories for new features.
 */
export const queryKeys = {
  // -------------------------------------------------------------
  // 🔄 1. Existing Application Keys (Backward Compatible)
  // -------------------------------------------------------------
  dashboard: ['dashboard'] as const,
  groups: ['groups'] as const,
  group: (id: string) => ['group', id] as const,
  friendsList: ['friendsList'] as const,
  friendGroupsList: ['friendGroupsList'] as const,
  myFriends: ['myFriends'] as const,
  myGroups: ['myGroups'] as const,
  attachmentUrl: (id?: string) => ['attachmentUrl', id] as const,
  notifications: (unreadOnly?: boolean, category?: string) =>
    ['notifications', unreadOnly ?? false, category ?? 'ALL'] as const,
  categories: (type: string, query?: string) => ['categories', type, query] as const,
  analytics: ['analytics'] as const,
  analyticsCategoryBreakdown: ['analytics-category-breakdown'] as const,
  analyticsFriendsBreakdown: ['analytics-friends-breakdown'] as const,
  groupReport: (groupId: string) => ['groupReport', groupId] as const,
  groupCategoryBreakdown: (groupId: string) => ['groupCategoryBreakdown', groupId] as const,
  appVersionCheck: (versionInfo: AppVersionInfo) => ['appVersionCheck', versionInfo] as const,
  allTransactions: (searchQuery?: string) =>
    ['allTransactions', { search: searchQuery || '' }] as const,

  // -------------------------------------------------------------
  // 🏢 2. Large-Scale Domain Key Factories (Modular Structure)
  // -------------------------------------------------------------
  auth: {
    all: ['auth'] as const,
    user: ['auth', 'user'] as const,
  },
  transactionsDomain: {
    all: ['transactions'] as const,
    list: (filters?: Record<string, unknown>) => ['transactions', 'list', filters] as const,
    detail: (id: string) => ['transactions', 'detail', id] as const,
    history: (id: string) => ['transactions', 'history', id] as const,
  },
  groupsDomain: {
    all: ['groups'] as const,
    list: (filters?: Record<string, unknown>) => ['groups', 'list', filters] as const,
    detail: (id: string) => ['groups', 'detail', id] as const,
    members: (id: string) => ['groups', id, 'members'] as const,
    balances: (id: string) => ['groups', id, 'balances'] as const,
    ledger: (id: string) => ['groups', id, 'ledger'] as const,
    activityLog: (id: string, filters?: Record<string, unknown>) =>
      ['groups', id, 'activity-log', filters] as const,
  },
  friendsDomain: {
    all: ['friends'] as const,
    list: () => ['friends', 'list'] as const,
    detail: (id: string) => ['friends', 'detail', id] as const,
    ledger: (friendId: string, groupId?: string) =>
      ['friends', friendId, 'ledger', groupId || ''] as const,
  },
  ai: {
    sessions: (limit?: number) => ['ai_sessions', limit ?? 20] as const,
    messages: (sessionId: string) => ['ai_session_messages', sessionId] as const,
  },
};

export const groupDetailsQueryKeys = {
  groupDetails: (id: string) => queryKeys.group(id),
  groupTransactions: (id: string) => ['transactions', 'group', id],
  friendTransactions: (id: string) => ['transactions', 'friend', id],
  friendLedger: (friendId: string, groupId: string) => ['friendLedger', friendId, groupId],
  importStatus: (groupId: string) => ['import-status', groupId],
  groupBalances: (groupId: string) => ['groupBalances', groupId],
  groupLedger: (groupId: string) => ['groupLedger', groupId],
  groupActivityLog: (groupId: string) => ['groups', groupId, 'activity-log'],
};

export const transactionDetailsQueryKeys = {
  detail: (id: string) => ['transactionDetail', id],
};

export const transactionHistoryQueryKeys = {
  byTransaction: (transactionId: string) => ['transaction-history', transactionId],
};
