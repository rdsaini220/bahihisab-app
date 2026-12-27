import { i18n } from '@/core/i18n';
import { PERMISSIONS, type PermissionCode } from './permissions';

export type FallbackMode = 'hide' | 'disabled' | 'locked' | 'paywall';

export interface PermissionFallbackPolicy {
  mode: FallbackMode;
  titleKey: string;
  messageKey: string;
  route?: string;
}

/**
 * Default i18n-backed fallback policies when a staff member lacks a permission.
 * NEVER show raw backend codes like `can_view_reports` to shopkeepers or staff.
 */
export const PERMISSION_FALLBACKS: Partial<Record<PermissionCode, PermissionFallbackPolicy>> = {
  [PERMISSIONS.VIEW_REPORTS]: {
    mode: 'hide',
    titleKey: 'authorization.viewReportsTitle',
    messageKey: 'authorization.viewReportsDesc',
  },
  [PERMISSIONS.VIEW_PROFIT]: {
    mode: 'hide',
    titleKey: 'authorization.viewProfitTitle',
    messageKey: 'authorization.viewProfitDesc',
  },
  [PERMISSIONS.CREATE_BILL]: {
    mode: 'hide',
    titleKey: 'authorization.createBillTitle',
    messageKey: 'authorization.createBillDesc',
  },
  [PERMISSIONS.DELETE_BILL]: {
    mode: 'hide',
    titleKey: 'authorization.deleteBillTitle',
    messageKey: 'authorization.deleteBillDesc',
  },
  [PERMISSIONS.VIEW_STOCK]: {
    mode: 'hide',
    titleKey: 'authorization.viewStockTitle',
    messageKey: 'authorization.viewStockDesc',
  },
  [PERMISSIONS.MANAGE_STOCK]: {
    mode: 'hide',
    titleKey: 'authorization.manageStockTitle',
    messageKey: 'authorization.manageStockDesc',
  },
  [PERMISSIONS.SCAN_PURCHASE]: {
    mode: 'hide',
    titleKey: 'authorization.scanPurchaseTitle',
    messageKey: 'authorization.scanPurchaseDesc',
  },
  [PERMISSIONS.LOG_WASTE]: {
    mode: 'hide',
    titleKey: 'authorization.logWasteTitle',
    messageKey: 'authorization.logWasteDesc',
  },
  [PERMISSIONS.MANAGE_TEAM]: {
    mode: 'hide',
    titleKey: 'authorization.manageTeamTitle',
    messageKey: 'authorization.manageTeamDesc',
  },
  [PERMISSIONS.MANAGE_SETTINGS]: {
    mode: 'hide',
    titleKey: 'authorization.manageSettingsTitle',
    messageKey: 'authorization.manageSettingsDesc',
  },
};

export function getPermissionFallback(code?: PermissionCode): {
  title: string;
  message: string;
} {
  const policy = code ? PERMISSION_FALLBACKS[code] : undefined;
  return {
    title: i18n.t(policy?.titleKey ?? 'authorization.defaultTitle'),
    message: i18n.t(policy?.messageKey ?? 'authorization.defaultMessage'),
  };
}
