/**
 * Single Source of Truth for Expo Router File Paths.
 * Eliminates string literal duplication and prevents broken routes if folders are renamed.
 */
export const PATHS = {
  AUTH: {
    LOGIN: '/(auth)/login' as const,
    REGISTER: '/(auth)/register' as const,
    ONBOARDING: '/(auth)/onboarding' as const,
    FORGOT_PASSWORD: '/(auth)/forgot-password' as const,
    VERIFY_PHONE: '/(auth)/verify-phone' as const,
    LOGIN_WITH_OTP: '/(auth)/login-with-otp' as const,
  },
  TABS: {
    HOME: '/(protected)/(tabs)/home' as const,
    GROUPS: '/(protected)/(tabs)/groups' as const,
    FRIENDS: '/(protected)/(tabs)/friends' as const,
    GROUP_FRIEND: '/(protected)/(tabs)/group-friend' as const,
    ACTIVITY: '/(protected)/(tabs)/activity' as const,
    PROFILE: '/(protected)/(tabs)/profile' as const,
    REPORTS: '/(protected)/(tabs)/reports' as const,
    AI: '/(protected)/(tabs)/ai' as const,
  },
  GROUP: {
    DETAIL: '/(protected)/group/[id]' as const,
    EDIT: '/(protected)/group/edit' as const,
    CREATE: '/(protected)/group/create' as const,
    REMINDERS: '/(protected)/group/reminders' as const,
    REPORT: '/(protected)/group/report' as const,
    SETTLE_UP: '/(protected)/group/settle-up' as const,
    ACTIVITY_LOG: '/(protected)/group/activity-log' as const,
    IMPORT: '/(protected)/group/import' as const,
  },
  TRANSACTION: {
    DETAIL: '/(protected)/transaction/[transactionId]' as const,
    EDIT: '/(protected)/transaction/edit' as const,
    ADD: '/(protected)/transaction/add' as const,
    ALL: '/(protected)/transactions/all' as const,
  },
  PROFILE: {
    PERSONAL_INFO: '/(protected)/profile/personal-info' as const,
    CHANGE_PASSWORD: '/(protected)/profile/change-password' as const,
    CHANGE_CONTACT: '/(protected)/profile/change-contact' as const,
    PREFERENCES: '/(protected)/profile/preferences' as const,
    GRIEVANCE_OFFICER: '/(protected)/profile/grievance-officer' as const,
    DELETE_ACCOUNT: '/(protected)/profile/delete-account' as const,
    EXPORT_DATA: '/(protected)/profile/export-data' as const,
  },
  REMINDERS: '/(protected)/reminders' as const,
  CONTACTS: '/(protected)/contacts' as const,
  MODAL: {
    SEARCH: '/(protected)/modal/search' as const,
    MEMBER_SELECT: '/(protected)/modal/member-select' as const,
  },
  OCR: '/(protected)/ocr' as const,
} as const;
