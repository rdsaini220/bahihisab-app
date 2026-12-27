/**
 * Central BahiHisab shop-level permission codes.
 * Mirrors backend `require_shop_permission("...")` checks 1:1.
 * Note: `can_manage_stock` is the canonical backend key (`can_edit_stock` supported as legacy alias).
 */
export const PERMISSIONS = {
  CREATE_BILL: 'can_create_bill',
  DELETE_BILL: 'can_delete_bill',
  EDIT_PRICE: 'can_edit_price',
  GIVE_DISCOUNT: 'can_give_discount',
  VIEW_STOCK: 'can_view_stock',
  MANAGE_STOCK: 'can_manage_stock',
  SCAN_PURCHASE: 'can_scan_purchase',
  LOG_WASTE: 'can_log_waste',
  VIEW_REPORTS: 'can_view_reports',
  VIEW_PROFIT: 'can_view_profit',
  MANAGE_TEAM: 'can_manage_team',
  MANAGE_SETTINGS: 'can_manage_settings',
} as const;

export type PermissionCode = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

/**
 * Exact 1:1 mirror of backend `core_common/permissions.py:SHOP_ROLE_PERMISSIONS`.
 * Used as baseline whenever the API response does not attach an explicit per-member override map.
 */
export const ROLE_DEFAULT_PERMISSIONS: Record<string, Partial<Record<PermissionCode, boolean>>> = {
  owner: {
    can_create_bill: true,
    can_edit_price: true,
    can_give_discount: true,
    can_delete_bill: true,
    can_view_stock: true,
    can_manage_stock: true,
    can_scan_purchase: true,
    can_log_waste: true,
    can_view_reports: true,
    can_view_profit: true,
    can_manage_settings: true,
    can_manage_team: true,
  },
  manager: {
    can_create_bill: true,
    can_edit_price: true,
    can_give_discount: true,
    can_delete_bill: true,
    can_view_stock: true,
    can_manage_stock: true,
    can_scan_purchase: true,
    can_log_waste: true,
    can_view_reports: true,
    can_view_profit: false,
    can_manage_settings: false,
    can_manage_team: false,
  },
  cashier: {
    can_create_bill: true,
    can_edit_price: false,
    can_give_discount: false,
    can_delete_bill: false,
    can_view_stock: true,
    can_manage_stock: false,
    can_scan_purchase: false,
    can_log_waste: false,
    can_view_reports: false,
    can_view_profit: false,
    can_manage_settings: false,
    can_manage_team: false,
  },
  stock_manager: {
    can_create_bill: false,
    can_edit_price: false,
    can_give_discount: false,
    can_delete_bill: false,
    can_view_stock: true,
    can_manage_stock: true,
    can_scan_purchase: true,
    can_log_waste: true,
    can_view_reports: false,
    can_view_profit: false,
    can_manage_settings: false,
    can_manage_team: false,
  },
  accountant: {
    can_create_bill: false,
    can_edit_price: false,
    can_give_discount: false,
    can_delete_bill: false,
    can_view_stock: true,
    can_manage_stock: false,
    can_scan_purchase: false,
    can_log_waste: false,
    can_view_reports: true,
    can_view_profit: true,
    can_manage_settings: false,
    can_manage_team: false,
  },
};

export function formatShopRoleLabel(role?: string | null): string {
  const key = (role ?? '').trim().toLowerCase();
  const labels: Record<string, string> = {
    owner: 'Owner',
    manager: 'Manager',
    cashier: 'Cashier',
    stock_manager: 'Stock Manager',
    accountant: 'Accountant',
  };
  if (labels[key]) return labels[key];
  if (!key) return 'Staff';
  return key
    .split('_')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}
