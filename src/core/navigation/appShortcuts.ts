import { routes } from './routes';

export type AppShortcutAction =
  | 'new-bill'
  | 'quick-bill'
  | 'purchase-ocr'
  | 'add-product';

export interface AppShortcutDefinition {
  id: string;
  action: AppShortcutAction;
  shortLabel: string;
  longLabel: string;
  iosSubtitle: string;
  iosSymbol: string;
  androidDrawable: string;
}

/**
 * Primary 4 Home Screen launcher shortcuts — kept in sync with `plugins/withAppShortcuts.js`.
 */
export const HOME_APP_SHORTCUTS: readonly AppShortcutDefinition[] = [
  {
    id: 'new_bill',
    action: 'new-bill',
    shortLabel: 'New Bill',
    longLabel: 'Scan & Create New Bill',
    iosSubtitle: 'Fast barcode POS checkout',
    iosSymbol: 'barcode.viewfinder',
    androidDrawable: 'ic_shortcut_new_bill',
  },
  {
    id: 'quick_bill',
    action: 'quick-bill',
    shortLabel: 'Quick Add',
    longLabel: 'Quick Add Loose Item Bill',
    iosSubtitle: 'Bill loose items without barcode',
    iosSymbol: 'plus.circle.fill',
    androidDrawable: 'ic_shortcut_quick_bill',
  },
  {
    id: 'purchase_ocr',
    action: 'purchase-ocr',
    shortLabel: 'Scan Purchase',
    longLabel: 'Scan Supplier Purchase Bill',
    iosSubtitle: 'AI OCR stock-in from bill photo',
    iosSymbol: 'doc.viewfinder',
    androidDrawable: 'ic_shortcut_purchase_ocr',
  },
  {
    id: 'add_product',
    action: 'add-product',
    shortLabel: 'Add Product',
    longLabel: 'Add Product to Inventory',
    iosSubtitle: 'Barcode lookup or manual entry',
    iosSymbol: 'shippingbox.fill',
    androidDrawable: 'ic_shortcut_add_product',
  },
] as const;

export function normalizeShortcutAction(rawAction?: string | string[]): AppShortcutAction | null {
  const value = Array.isArray(rawAction) ? rawAction[0] : rawAction;
  if (!value || typeof value !== 'string') return null;
  const normalized = value.trim().toLowerCase();

  switch (normalized) {
    case 'new-bill':
    case 'new_bill':
    case 'scan':
      return 'new-bill';
    case 'quick-bill':
    case 'quick_bill':
    case 'quick-add':
      return 'quick-bill';
    case 'purchase-ocr':
    case 'purchase_ocr':
    case 'ocr':
      return 'purchase-ocr';
    case 'add-product':
    case 'add_product':
      return 'add-product';
    default:
      return null;
  }
}

export function resolveAppShortcutTarget(rawAction?: string | string[]) {
  const action = normalizeShortcutAction(rawAction);

  switch (action) {
    case 'new-bill':
      return routes.billing.scan;
    case 'quick-bill':
      return routes.billing.quickAdd;
    case 'purchase-ocr':
      return routes.purchases.ocr();
    case 'add-product':
      return routes.products.form();
    default:
      return routes.tabs.home;
  }
}
