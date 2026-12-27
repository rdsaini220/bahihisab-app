import { useShopStore } from '@/core/store/shop.store';

export type InventoryMode = 'billing_only' | 'flexible' | 'strict';

export interface InventoryModeFlags {
  mode: InventoryMode;
  trackInventory: boolean;
  allowNegativeStock: boolean;
  isBillingOnly: boolean;
  isFlexible: boolean;
  isStrict: boolean;
}

export function resolveInventoryMode(
  modulesConfig?: Record<string, boolean> | null
): InventoryModeFlags {
  const cfg = modulesConfig ?? {};
  const trackInventory = cfg.track_inventory !== false;
  const allowNegativeStock = cfg.allow_negative_stock !== false;

  if (!trackInventory) {
    return {
      mode: 'billing_only',
      trackInventory: false,
      allowNegativeStock: true,
      isBillingOnly: true,
      isFlexible: false,
      isStrict: false,
    };
  }

  return {
    mode: allowNegativeStock ? 'flexible' : 'strict',
    trackInventory: true,
    allowNegativeStock,
    isBillingOnly: false,
    isFlexible: allowNegativeStock,
    isStrict: !allowNegativeStock,
  };
}

export function inventoryModeToFlags(mode: InventoryMode): {
  track_inventory: boolean;
  allow_negative_stock: boolean;
} {
  if (mode === 'billing_only') {
    return { track_inventory: false, allow_negative_stock: true };
  }
  if (mode === 'strict') {
    return { track_inventory: true, allow_negative_stock: false };
  }
  return { track_inventory: true, allow_negative_stock: true };
}

/**
 * Single reactive source of truth for the active shop's inventory mode:
 * - `billing_only`: No stock deduction, purchases/alerts/stock-value hidden.
 * - `flexible` (default): Stock & purchases ON, 0 stock sales allowed (`0 -> -3 -> +7`).
 * - `strict`: Stock & purchases ON, blocks sales below 0.
 */
export function useInventoryMode(): InventoryModeFlags {
  const cfg = useShopStore((s) => s.activeShop?.modules_config_json);
  return resolveInventoryMode(cfg);
}
