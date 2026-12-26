import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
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
        set({
          activeShop: shop,
          activeShopRole: role,
          permissions: permissions ?? (role === 'owner' ? { can_create_bill: true, can_delete_bill: true, can_edit_price: true, can_give_discount: true, can_view_stock: true, can_edit_stock: true, can_scan_purchase: true, can_log_waste: true, can_view_reports: true, can_view_profit: true, can_manage_team: true, can_manage_settings: true } : {}),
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
        if (activeShopRole === 'owner') return true;
        return Boolean(permissions[key]);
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
