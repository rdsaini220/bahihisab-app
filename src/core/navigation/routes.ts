import { PATHS } from './paths';
import type { InvoiceId, ProductId } from './types';

function assertValidId(id: string, name: string): void {
  if (__DEV__) {
    if (!id || typeof id !== 'string' || id.trim() === '') {
      console.warn(
        `[Navigation Warning]: Invalid ${name} provided: "${id}". Route execution may fail.`
      );
    }
  }
}

/**
 * Legacy-compatible route constants mapped to BahiHisab POS screens.
 */
export const ROUTES = {
  AUTH: {
    LOGIN: PATHS.AUTH.LOGIN,
    REGISTER: PATHS.AUTH.REGISTER,
    ONBOARDING: PATHS.AUTH.ONBOARDING,
    FORGOT_PASSWORD: PATHS.AUTH.FORGOT_PASSWORD,
    VERIFY_PHONE: PATHS.AUTH.VERIFY_PHONE,
    SHOP_SETUP: PATHS.AUTH.SHOP_SETUP,
  },
  APP: {
    DASHBOARD: PATHS.TABS.HOME,
    STOCK: PATHS.TABS.STOCK,
    UDHAR: PATHS.TABS.UDHAR,
    REPORTS: PATHS.TABS.REPORTS,
    SETTINGS: PATHS.TABS.SETTINGS,
  },
} as const;

/**
 * Production Typed Navigation Factory (BahiHisab POS).
 */
export const routes = {
  auth: {
    login: PATHS.AUTH.LOGIN,
    loginWithOtp: PATHS.AUTH.LOGIN_WITH_OTP,
    verifyPhone: PATHS.AUTH.VERIFY_PHONE,
    register: PATHS.AUTH.REGISTER,
    onboarding: PATHS.AUTH.ONBOARDING,
    forgotPassword: PATHS.AUTH.FORGOT_PASSWORD,
    shopSetup: PATHS.AUTH.SHOP_SETUP,
  },

  tabs: {
    home: PATHS.TABS.HOME,
    stock: PATHS.TABS.STOCK,
    udhar: PATHS.TABS.UDHAR,
    reports: PATHS.TABS.REPORTS,
    settings: PATHS.TABS.SETTINGS,
    error: PATHS.TABS.ERROR,
  },

  udhar: {
    hub: PATHS.TABS.UDHAR,
    detail: (partyId: string) => {
      assertValidId(partyId, 'PartyId');
      return {
        pathname: PATHS.UDHAR.DETAIL,
        params: { partyId },
      };
    },
    recordPayment: (params: {
      partyId: string;
      partyName?: string;
      direction?: 'in' | 'out';
      currentDue?: string;
      phone?: string;
      invoiceId?: string;
      purchaseId?: string;
    }) => {
      assertValidId(params.partyId, 'PartyId');
      return {
        pathname: PATHS.UDHAR.RECORD_PAYMENT,
        params,
      };
    },
  },

  expenses: {
    hub: PATHS.EXPENSES,
    open: (params?: { tab?: 'galla' | 'expenses'; addExpense?: '1' }) => ({
      pathname: PATHS.EXPENSES,
      params: params ?? {},
    }),
  },

  reports: {
    insights: PATHS.REPORTS.INSIGHTS,
    analytics: PATHS.REPORTS.ANALYTICS,
  },

  billing: {
    scan: PATHS.BILLING.SCAN,
    quickAdd: PATHS.BILLING.QUICK_ADD,
    checkout: (query?: { invoiceId?: InvoiceId }) => {
      if (query?.invoiceId) {
        assertValidId(query.invoiceId, 'InvoiceId');
      }
      return {
        pathname: PATHS.BILLING.CHECKOUT,
        params: query ?? {},
      };
    },
    invoices: PATHS.BILLING.INVOICES,
    detail: (invoiceId: InvoiceId) => {
      assertValidId(invoiceId, 'InvoiceId');
      return {
        pathname: PATHS.BILLING.DETAIL,
        params: { invoiceId },
      };
    },
    estimatesReturns: PATHS.BILLING.ESTIMATES_RETURNS,
  },

  products: {
    form: (query?: { productId?: ProductId; barcode?: string }) => ({
      pathname: PATHS.PRODUCTS.FORM,
      params: query ?? {},
    }),
    alerts: (query?: { tab?: 'expiring' | 'out' | 'low' }) => ({
      pathname: PATHS.PRODUCTS.ALERTS,
      params: query ?? {},
    }),
  },

  waste: {
    entry: (query?: { productId?: ProductId; productName?: string; unitCost?: string }) => ({
      pathname: PATHS.WASTE,
      params: query ?? {},
    }),
  },

  purchases: {
    list: PATHS.PURCHASES.LIST,
    detail: (purchaseId: string) => {
      assertValidId(purchaseId, 'PurchaseId');
      return {
        pathname: PATHS.PURCHASES.DETAIL,
        params: { purchaseId },
      };
    },
    ocr: (query?: { sharedImageUri?: string }) => ({
      pathname: PATHS.PURCHASES.OCR,
      params: query ?? {},
    }),
  },

  notifications: PATHS.NOTIFICATIONS,

  qr: {
    scan: PATHS.QR.SCAN,
  },

  settings: {
    main: PATHS.TABS.SETTINGS,
    designer: PATHS.SETTINGS.DESIGNER,
    team: PATHS.SETTINGS.TEAM,
    subscription: PATHS.SETTINGS.SUBSCRIPTION,
    shopProfile: PATHS.SETTINGS.SHOP_PROFILE,
    auditLogs: PATHS.SETTINGS.AUDIT_LOGS,
  },

  profile: {
    main: PATHS.TABS.SETTINGS,
    personalInfo: PATHS.PROFILE.PERSONAL_INFO,
    changePassword: PATHS.PROFILE.CHANGE_PASSWORD,
    changeContact: PATHS.PROFILE.CHANGE_CONTACT,
    preferences: PATHS.PROFILE.PREFERENCES,
    grievanceOfficer: PATHS.PROFILE.GRIEVANCE_OFFICER,
    deleteAccount: PATHS.PROFILE.DELETE_ACCOUNT,
    exportData: PATHS.PROFILE.EXPORT_DATA,
  },

  modal: {
    search: PATHS.MODAL.SEARCH,
    filters: PATHS.MODAL.FILTERS,
  },
};
