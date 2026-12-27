import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { ROLE_DEFAULT_PERMISSIONS } from '@/core/authorization/constants/permissions';
import { APP_CONSTANTS } from '@/core/constants/app.constants';
import { DEFAULT_LOCALE, normalizeLocale, type AppLocale } from '@/core/i18n/config';
import type { Shop, ShopPermissions, ShopRole } from '@/types/pos';

interface ShopStoreState {
  activeShop: Shop | null;
  activeShopRole: ShopRole | null;
  permissions: ShopPermissions;
  locale: AppLocale;
  lastSyncCursor: string | null;

  setActiveShop: (shop: Shop, role: ShopRole, permissions?: ShopPermissions) => void;
  updateShop: (partial: Partial<Shop>) => void;
  setLocale: (locale: AppLocale) => void;
  setLastSyncCursor: (iso: string | null) => void;
  hasPermission: (key: keyof ShopPermissions) => boolean;
  reset: () => void;
}

export const useShopStore = create<ShopStoreState>()(
  persist(
    (set, get) => ({
      activeShop: null,
      activeShopRole: null,
      permissions: {},
      locale: DEFAULT_LOCALE,
      lastSyncCursor: null,

      setActiveShop: (shop, role, permissions) => {
        const normalizedRole = (role ?? '').toLowerCase();
        const defaults = ROLE_DEFAULT_PERMISSIONS[normalizedRole] ?? {};
        set({
          activeShop: shop,
          activeShopRole: role,
          permissions: { ...defaults, ...(permissions ?? {}) },
        });
      },

      updateShop: (partial) => {
        const current = get().activeShop;
        if (!current) return;
        set({ activeShop: { ...current, ...partial } });
      },

      setLocale: (locale) => set({ locale: normalizeLocale(locale) }),

      setLastSyncCursor: (iso) => set({ lastSyncCursor: iso }),

      hasPermission: (key) => {
        const { activeShopRole, permissions } = get();
        const normalizedRole = (activeShopRole ?? '').toLowerCase();
        if (normalizedRole === 'owner') return true;
        if (key === 'can_manage_stock' || key === 'can_edit_stock') {
          if (typeof permissions.can_manage_stock === 'boolean') return permissions.can_manage_stock;
          if (typeof permissions.can_edit_stock === 'boolean') return permissions.can_edit_stock;
          return Boolean(ROLE_DEFAULT_PERMISSIONS[normalizedRole]?.can_manage_stock);
        }
        const explicit = permissions[key];
        if (typeof explicit === 'boolean') return explicit;
        return Boolean(ROLE_DEFAULT_PERMISSIONS[normalizedRole]?.[key]);
      },

      reset: () => {
        set({
          activeShop: null,
          activeShopRole: null,
          permissions: {},
          lastSyncCursor: null,
        });
      },
    }),
    {
      name: APP_CONSTANTS.STORAGE_KEYS.SHOP_STORAGE,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        activeShop: state.activeShop,
        activeShopRole: state.activeShopRole,
        permissions: state.permissions,
        locale: state.locale,
        lastSyncCursor: state.lastSyncCursor,
      }),
    }
  )
);
