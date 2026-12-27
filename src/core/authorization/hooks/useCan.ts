import { useShopStore } from '@/core/store/shop.store';
import type { ShopPermissions } from '@/types/pos';
import { ROLE_DEFAULT_PERMISSIONS, type PermissionCode } from '../constants/permissions';

/**
 * Resolve a single permission flag against the active shop role & permission map.
 * Priority: owner → explicit backend override (true/false) → role default matrix.
 * Handles the `can_manage_stock` ↔ `can_edit_stock` legacy alias cleanly.
 */
export function checkShopPermission(
  role: string | null | undefined,
  permissions: ShopPermissions,
  code: PermissionCode
): boolean {
  const normalizedRole = (role ?? '').trim().toLowerCase();
  if (normalizedRole === 'owner') return true;

  if (code === 'can_manage_stock') {
    if (typeof permissions.can_manage_stock === 'boolean') return permissions.can_manage_stock;
    if (typeof permissions.can_edit_stock === 'boolean') return permissions.can_edit_stock;
    return Boolean(ROLE_DEFAULT_PERMISSIONS[normalizedRole]?.can_manage_stock);
  }

  const explicit = permissions[code];
  if (typeof explicit === 'boolean') return explicit;
  return Boolean(ROLE_DEFAULT_PERMISSIONS[normalizedRole]?.[code]);
}

/**
 * O(1) reactive hook checking one permission or all permissions in an array.
 * Reads directly from `useShopStore` (single source of truth — zero sync drift).
 */
export const useCan = (permission: PermissionCode | readonly PermissionCode[]): boolean => {
  return useShopStore((state) => {
    if (Array.isArray(permission)) {
      return permission.every((code) =>
        checkShopPermission(state.activeShopRole, state.permissions, code)
      );
    }
    return checkShopPermission(
      state.activeShopRole,
      state.permissions,
      permission as PermissionCode
    );
  });
};

/**
 * Returns true if the current user holds ANY of the provided permissions.
 */
export const useCanAny = (permissions: readonly PermissionCode[]): boolean => {
  return useShopStore((state) =>
    permissions.some((code) =>
      checkShopPermission(state.activeShopRole, state.permissions, code)
    )
  );
};

export const useIsShopOwner = (): boolean => {
  return useShopStore((state) => state.activeShopRole === 'owner');
};
