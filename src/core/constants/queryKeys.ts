import { AppVersionInfo } from '@/features/app-update/types';
import { posQueryKeys } from './posQueryKeys';

export { posQueryKeys };

/**
 * Standard Query Keys string constants (BahiHisab POS)
 */
export const QUERY_KEYS = {
  USER_PROFILE: 'user_profile',
  SHOP: 'shop',
  PRODUCTS: 'products',
  INVOICES: 'invoices',
  PURCHASES: 'purchases',
} as const;

/**
 * Unified Query Key Factory combining POS domain keys with shared app keys.
 */
export const queryKeys = {
  ...posQueryKeys,
  attachmentUrl: (id?: string) => ['attachmentUrl', id] as const,
  notifications: (unreadOnly?: boolean, category?: string) =>
    ['notifications', unreadOnly ?? false, category ?? 'ALL'] as const,
  appVersionCheck: (versionInfo: AppVersionInfo) => ['appVersionCheck', versionInfo] as const,
  auth: {
    all: ['auth'] as const,
    user: ['auth', 'user'] as const,
  },
};
