import { PATHS } from './paths';
import { routes } from './routes';

export type AppShortcutAction =
  | 'add-transaction'
  | 'scan-receipt'
  | 'create-group'
  | 'add-friend'
  | 'ask-bahiai'
  | 'all-transactions';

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
 * Primary 4 Home Screen launcher shortcuts (Android App Shortcuts & iOS Quick Actions).
 * Keeping 4 items ensures consistent display across all Android launchers and iOS.
 */
export const HOME_APP_SHORTCUTS: readonly AppShortcutDefinition[] = [
  {
    id: 'add_transaction',
    action: 'add-transaction',
    shortLabel: 'Add Transaction',
    longLabel: 'Add New Transaction',
    iosSubtitle: 'Log expense, income or split',
    iosSymbol: 'plus.circle.fill',
    androidDrawable: 'ic_shortcut_add_transaction',
  },
  {
    id: 'scan_receipt',
    action: 'scan-receipt',
    shortLabel: 'Scan Receipt',
    longLabel: 'Scan Bill or UPI Receipt',
    iosSubtitle: 'Auto-fill from bill or UPI',
    iosSymbol: 'qrcode.viewfinder',
    androidDrawable: 'ic_shortcut_scan_receipt',
  },
  {
    id: 'create_group',
    action: 'create-group',
    shortLabel: 'Create Group',
    longLabel: 'Create Group & Add Expense',
    iosSubtitle: 'Start a group then log transaction',
    iosSymbol: 'person.2.fill',
    androidDrawable: 'ic_shortcut_create_group',
  },
  {
    id: 'ask_bahiai',
    action: 'ask-bahiai',
    shortLabel: 'Ask BahiAI',
    longLabel: 'Ask BahiAI Assistant',
    iosSubtitle: 'Insights, balances & chat',
    iosSymbol: 'sparkles',
    androidDrawable: 'ic_shortcut_ask_bahiai',
  },
] as const;

export function normalizeShortcutAction(rawAction?: string | string[]): AppShortcutAction | null {
  const value = Array.isArray(rawAction) ? rawAction[0] : rawAction;
  if (!value || typeof value !== 'string') return null;
  const normalized = value.trim().toLowerCase();

  switch (normalized) {
    case 'add-transaction':
    case 'add_transaction':
      return 'add-transaction';
    case 'scan-receipt':
    case 'scan_receipt':
    case 'scan':
      return 'scan-receipt';
    case 'create-group':
    case 'create_group':
      return 'create-group';
    case 'add-friend':
    case 'add_friend':
      return 'add-friend';
    case 'ask-bahiai':
    case 'ask_bahiai':
    case 'ai':
      return 'ask-bahiai';
    case 'all-transactions':
    case 'all_transactions':
    case 'transactions':
      return 'all-transactions';
    default:
      return null;
  }
}

export function resolveAppShortcutTarget(rawAction?: string | string[]) {
  const action = normalizeShortcutAction(rawAction);

  switch (action) {
    case 'add-transaction':
      return routes.transaction.add();
    case 'scan-receipt':
      return routes.ocr();
    case 'create-group':
      return {
        pathname: PATHS.GROUP.CREATE,
        params: { returnToTransaction: 'true' },
      };
    case 'add-friend':
      return routes.contacts.list({ mode: 'addFriend', returnToTransaction: 'true' });
    case 'ask-bahiai':
      return routes.tabs.ai;
    case 'all-transactions':
      return routes.transaction.all;
    default:
      return routes.tabs.home;
  }
}
