/**
 * Single Source of Truth for Expo Router File Paths (BahiHisab POS).
 * Eliminates string literal duplication and prevents broken routes if folders are renamed.
 */
export const PATHS = {
  AUTH: {
    LOGIN: '/(auth)/login' as const,
    LOGIN_WITH_OTP: '/(auth)/login-with-otp' as const,
    VERIFY_PHONE: '/(auth)/verify-phone' as const,
    REGISTER: '/(auth)/register' as const,
    ONBOARDING: '/(auth)/onboarding' as const,
    FORGOT_PASSWORD: '/(auth)/forgot-password' as const,
    SHOP_SETUP: '/(auth)/shop-setup' as const,
  },
  TABS: {
    HOME: '/(protected)/(tabs)/home' as const,
    STOCK: '/(protected)/(tabs)/stock' as const,
    UDHAR: '/(protected)/(tabs)/udhar' as const,
    REPORTS: '/(protected)/(tabs)/reports' as const,
    SETTINGS: '/(protected)/(tabs)/settings' as const,
    ERROR: '/(protected)/(tabs)/error' as const,
  },
  UDHAR: {
    DETAIL: '/(protected)/udhar/[partyId]' as const,
    RECORD_PAYMENT: '/(protected)/udhar/record-payment' as const,
  },
  EXPENSES: '/(protected)/expenses' as const,
  REPORTS: {
    INSIGHTS: '/(protected)/reports/insights' as const,
    ANALYTICS: '/(protected)/reports/analytics' as const,
  },
  BILLING: {
    SCAN: '/(protected)/billing/scan' as const,
    QUICK_ADD: '/(protected)/billing/quick-add' as const,
    CHECKOUT: '/(protected)/billing/checkout' as const,
    INVOICES: '/(protected)/billing/invoices' as const,
    DETAIL: '/(protected)/billing/[invoiceId]' as const,
    ESTIMATES_RETURNS: '/(protected)/billing/estimates-returns' as const,
  },
  PRODUCTS: {
    FORM: '/(protected)/products/form' as const,
    ALERTS: '/(protected)/products/alerts' as const,
  },
  WASTE: '/(protected)/waste' as const,
  PURCHASES: {
    LIST: '/(protected)/purchases' as const,
    DETAIL: '/(protected)/purchases/[purchaseId]' as const,
    OCR: '/(protected)/purchases/ocr' as const,
  },
  NOTIFICATIONS: '/(protected)/notifications' as const,
  QR: {
    SCAN: '/(protected)/qr/scan' as const,
  },
  SETTINGS: {
    DESIGNER: '/(protected)/settings/invoice-designer' as const,
    TEAM: '/(protected)/settings/team' as const,
    SUBSCRIPTION: '/(protected)/settings/subscription' as const,
    SHOP_PROFILE: '/(protected)/settings/shop-profile' as const,
    AUDIT_LOGS: '/(protected)/settings/audit-logs' as const,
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
  MODAL: {
    SEARCH: '/(protected)/modal/search' as const,
    FILTERS: '/(protected)/modal/filters' as const,
  },
} as const;
