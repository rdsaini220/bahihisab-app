import { PATHS } from './paths';
import { GroupId, TransactionId, GroupTypeUnion, ContactModeUnion } from './types';

/**
 * Development Assertion Guard: Validates that dynamic IDs are non-empty strings.
 */
function assertValidId(id: string, name: string): void {
  if (__DEV__) {
    if (!id || typeof id !== 'string' || id.trim() === '') {
      console.warn(
        `[Navigation Warning]: Invalid ${name} provided: "${id}". Route execution may fail.`
      );
    }
  }
}

// Legacy / Backward Compatible Routes object
export const ROUTES = {
  AUTH: {
    LOGIN: PATHS.AUTH.LOGIN,
    REGISTER: PATHS.AUTH.REGISTER,
    ONBOARDING: PATHS.AUTH.ONBOARDING,
    FORGOT_PASSWORD: PATHS.AUTH.FORGOT_PASSWORD,
    VERIFY_PHONE: PATHS.AUTH.VERIFY_PHONE,
  },
  APP: {
    DASHBOARD: PATHS.TABS.HOME,
    TRANSACTIONS: PATHS.TABS.GROUPS,
    PROFILE: PATHS.TABS.PROFILE,
    GROUPS: PATHS.TABS.GROUPS,
    FRIENDS: PATHS.TABS.FRIENDS,
    CONTACTS: PATHS.CONTACTS,
    REPORTS: PATHS.TABS.REPORTS,
    ACTIVITY: PATHS.TABS.ACTIVITY,
    AI_AGENT: PATHS.TABS.AI,
  },
} as const;

/**
 * 🚀 Enterprise Production Typed Navigation Factory
 * Uses PATHS as Single Source of Truth + Strict Type Aliases + Development Parameter Validation.
 */
export const routes = {
  // ── Auth Domain ─────────────────────────
  auth: {
    login: PATHS.AUTH.LOGIN,
    register: PATHS.AUTH.REGISTER,
    onboarding: PATHS.AUTH.ONBOARDING,
    forgotPassword: PATHS.AUTH.FORGOT_PASSWORD,
    verifyPhone: PATHS.AUTH.VERIFY_PHONE,
    loginWithOtp: PATHS.AUTH.LOGIN_WITH_OTP,
  },

  // ── Main Tabs Domain ────────────────────
  tabs: {
    home: PATHS.TABS.HOME,
    groups: PATHS.TABS.GROUPS,
    friends: PATHS.TABS.FRIENDS,
    groupFriend: (query?: { tab?: 'groups' | 'friends' }) => ({
      pathname: PATHS.TABS.GROUP_FRIEND,
      params: query || {},
    }),
    activity: PATHS.TABS.ACTIVITY,
    profile: PATHS.TABS.PROFILE,
    reports: PATHS.TABS.REPORTS,
    ai: PATHS.TABS.AI,
  },

  // ── Groups Domain ───────────────────────
  group: {
    detail: (
      id: GroupId,
      query?: {
        groupType?: GroupTypeUnion;
        friendId?: string;
        friendPhone?: string;
        initialTab?: 'Feed' | 'Ledger' | 'Members' | 'Manage';
      }
    ) => {
      assertValidId(id, 'GroupId');
      return {
        pathname: PATHS.GROUP.DETAIL,
        params: { id, ...query },
      };
    },
    edit: (id: GroupId) => {
      assertValidId(id, 'GroupId');
      return {
        pathname: PATHS.GROUP.EDIT,
        params: { id },
      };
    },
    create: PATHS.GROUP.CREATE,
    reminders: (
      id: GroupId,
      query?: {
        groupName?: string;
        displayTitle?: string;
        friendName?: string;
        friendId?: string;
        groupType?: GroupTypeUnion;
      }
    ) => {
      assertValidId(id, 'GroupId');
      return {
        pathname: PATHS.GROUP.REMINDERS,
        params: { groupId: id, ...query },
      };
    },
    report: (id: GroupId, query?: { groupName?: string }) => {
      assertValidId(id, 'GroupId');
      return {
        pathname: PATHS.GROUP.REPORT,
        params: { groupId: id, ...query },
      };
    },
    settleUp: (id: GroupId, query?: { groupName?: string; groupType?: string }) => {
      assertValidId(id, 'GroupId');
      return {
        pathname: PATHS.GROUP.SETTLE_UP,
        params: { id, ...(query || {}) },
      };
    },
    activityLog: (id: GroupId, query?: { groupName?: string; displayTitle?: string }) => {
      assertValidId(id, 'GroupId');
      return {
        pathname: PATHS.GROUP.ACTIVITY_LOG,
        params: { groupId: id, ...(query || {}) },
      };
    },
    import: (
      id: GroupId,
      query?: { groupName?: string; displayTitle?: string; friendId?: string }
    ) => {
      assertValidId(id, 'GroupId');
      return {
        pathname: PATHS.GROUP.IMPORT,
        params: { groupId: id, ...(query || {}) },
      };
    },
  },

  // ── Transactions Domain ─────────────────
  transaction: {
    detail: (id: TransactionId, query?: { groupId?: string }) => {
      assertValidId(id, 'TransactionId');
      return {
        pathname: PATHS.TRANSACTION.DETAIL,
        params: { transactionId: id, ...query },
      };
    },
    edit: (id: TransactionId) => {
      assertValidId(id, 'TransactionId');
      return {
        pathname: PATHS.TRANSACTION.EDIT,
        params: { transactionId: id },
      };
    },
    add: (query?: {
      groupId?: GroupId;
      friendId?: string;
      payerId?: string;
      reminderId?: string;
      amount?: string;
      description?: string;
      groupType?: GroupTypeUnion;
      transactionType?: string;
      source?: string;
    }) => ({
      pathname: PATHS.TRANSACTION.ADD,
      params: query || {},
    }),
    all: PATHS.TRANSACTION.ALL,
  },

  // ── Profile Domain ──────────────────────
  profile: {
    main: PATHS.TABS.PROFILE,
    personalInfo: PATHS.PROFILE.PERSONAL_INFO,
    changePassword: PATHS.PROFILE.CHANGE_PASSWORD,
    changeContact: PATHS.PROFILE.CHANGE_CONTACT,
    preferences: PATHS.PROFILE.PREFERENCES,
    grievanceOfficer: PATHS.PROFILE.GRIEVANCE_OFFICER,
    deleteAccount: PATHS.PROFILE.DELETE_ACCOUNT,
    exportData: PATHS.PROFILE.EXPORT_DATA,
  },

  // ── Reminders Domain ────────────────────
  reminders: {
    all: PATHS.REMINDERS,
  },

  // ── Contacts Domain ─────────────────────
  contacts: {
    list: (query?: { mode?: ContactModeUnion; limit?: number; returnToTransaction?: string }) => ({
      pathname: PATHS.CONTACTS,
      params: query || {},
    }),
  },

  // ── Modals & Drawers Domain ─────────────
  modal: {
    search: PATHS.MODAL.SEARCH,
    memberSelect: (query?: {
      mode?: ContactModeUnion;
      limit?: number;
      showGroups?: boolean;
      showFriends?: boolean;
      groupId?: GroupId;
    }) => ({
      pathname: PATHS.MODAL.MEMBER_SELECT,
      params: {
        mode: query?.mode,
        limit: query?.limit,
        showGroups: query?.showGroups ? 'true' : undefined,
        showFriends: query?.showFriends ? 'true' : undefined,
        groupId: query?.groupId,
      },
    }),
  },

  // ── Tools Domain ────────────────────────
  ocr: (query?: { sharedImageUri?: string }) => ({
    pathname: PATHS.OCR,
    params: query || {},
  }),
};
