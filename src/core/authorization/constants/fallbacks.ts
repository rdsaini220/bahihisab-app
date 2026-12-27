import { PERMISSIONS, type PermissionCode } from './permissions';

export type FallbackMode = 'hide' | 'disabled' | 'locked' | 'paywall';

export interface PermissionFallbackPolicy {
  mode: FallbackMode;
  title: string;
  message: string;
  route?: string;
}

/**
 * Default user-friendly fallback policies when a staff member lacks a permission.
 * NEVER show raw backend codes like `can_view_reports` to shopkeepers or staff.
 */
export const PERMISSION_FALLBACKS: Partial<Record<PermissionCode, PermissionFallbackPolicy>> = {
  [PERMISSIONS.VIEW_REPORTS]: {
    mode: 'hide',
    title: 'Reports Access Nahi Hai',
    message:
      'Reports, profit aur analytics sirf shop owner ya authorized staff dekh sakte hain. Access ke liye apne shop owner se baat karein.',
  },
  [PERMISSIONS.VIEW_PROFIT]: {
    mode: 'hide',
    title: 'Profit Hidden Hai',
    message: 'Profit margin dekhne ki permission aapke account par enable nahi hai.',
  },
  [PERMISSIONS.CREATE_BILL]: {
    mode: 'hide',
    title: 'Billing Access Nahi Hai',
    message:
      'Bill banane, Udhar aur Galla dekhne ki permission aapke account par enable nahi hai. Shop owner se access lein.',
  },
  [PERMISSIONS.DELETE_BILL]: {
    mode: 'hide',
    title: 'Delete Allowed Nahi',
    message: 'Bill delete ya cancel karne ki permission sirf shop owner ya manager ke paas hai.',
  },
  [PERMISSIONS.VIEW_STOCK]: {
    mode: 'hide',
    title: 'Stock Access Nahi Hai',
    message: 'Stock list aur alerts dekhne ki permission aapke account par enable nahi hai.',
  },
  [PERMISSIONS.MANAGE_STOCK]: {
    mode: 'hide',
    title: 'Stock Edit Allowed Nahi',
    message: 'Naya item add ya stock update karne ki permission aapke account par nahi hai.',
  },
  [PERMISSIONS.SCAN_PURCHASE]: {
    mode: 'hide',
    title: 'Purchase Scan Allowed Nahi',
    message: 'Purchase bill scan ya add karne ki permission aapke account par enable nahi hai.',
  },
  [PERMISSIONS.LOG_WASTE]: {
    mode: 'hide',
    title: 'Kharch / Waste Entry Allowed Nahi',
    message: 'Kharch ya waste record karne ki permission aapke account par enable nahi hai.',
  },
  [PERMISSIONS.MANAGE_TEAM]: {
    mode: 'hide',
    title: 'Team Access Nahi Hai',
    message: 'Staff aur permissions manage karne ka access sirf shop owner ke paas hai.',
  },
  [PERMISSIONS.MANAGE_SETTINGS]: {
    mode: 'hide',
    title: 'Settings Locked Hai',
    message: 'Shop settings, invoice design aur plan sirf shop owner change kar sakte hain.',
  },
};

export function getPermissionFallback(code?: PermissionCode): {
  title: string;
  message: string;
} {
  const policy = code ? PERMISSION_FALLBACKS[code] : undefined;
  return {
    title: policy?.title ?? 'Access Restricted',
    message:
      policy?.message ??
      'Is section ka access aapke account par enable nahi hai. Access ke liye apne shop owner se baat karein.',
  };
}
