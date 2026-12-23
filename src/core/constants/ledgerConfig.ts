import { colors } from '@/core/theme/colors';
import { Ionicons } from '@expo/vector-icons';

export type IoniconsGlyph = keyof typeof Ionicons.glyphMap;

export const TRANSACTION_ICONS: Record<string, IoniconsGlyph> = {
    EXPENSE: 'wallet-outline',
    INCOME: 'trending-up-outline',
    INVESTMENT: 'bar-chart-outline',
    LOAN: 'cash-outline',
    SETTLEMENT: 'swap-horizontal-outline',
} as const;

export const TRANSACTION_ICONS_SOLID: Record<string, IoniconsGlyph> = {
    EXPENSE: 'wallet',
    INCOME: 'trending-up',
    INVESTMENT: 'bar-chart',
    LOAN: 'cash',
    SETTLEMENT: 'swap-horizontal',
} as const;

export const GROUP_ICONS: Record<string, IoniconsGlyph> = {
    SHARED: 'people-outline',
    FRIEND: 'person-outline',
} as const;

export const GROUP_ICONS_SOLID: Record<string, IoniconsGlyph> = {
    SHARED: 'people',
    FRIEND: 'person',
} as const;

export const LOAN_ICON_CONFIG = {
    icon: TRANSACTION_ICONS.LOAN,
    iconFamily: 'Ionicons' as const,
};

export const HUB_ACTION_ICONS = {
    GROUP: 'people',
    FRIEND: 'people-circle',
    TRANSACTION: 'receipt-outline',
    NEW_GROUP: 'people',
    ADD_FRIEND: 'person-add',
    SCAN: 'scan-outline',
    ADD_TRANSACTION: 'receipt-outline',
    AI: 'sparkles',
} as const;

export type ThemeIconFamily = 'Ionicons' | 'MaterialCommunityIcons';

export type ThemeIconVariant =
    | 'primary'
    | 'income'
    | 'expense'
    | 'investment'
    | 'loan'
    | 'group'
    | 'friend'
    | 'transaction'
    | 'new-group'
    | 'add-friend'
    | 'add-transaction'
    | 'scan'
    | 'add'
    | 'ai'
    | 'custom';

export interface VariantIconConfig {
    icon: string;
    iconFamily: ThemeIconFamily;
}

export const VARIANT_ICON_MAP: Record<ThemeIconVariant, VariantIconConfig> = {
    income: { icon: TRANSACTION_ICONS.INCOME, iconFamily: 'Ionicons' },
    expense: { icon: TRANSACTION_ICONS.EXPENSE, iconFamily: 'Ionicons' },
    investment: { icon: TRANSACTION_ICONS.INVESTMENT, iconFamily: 'Ionicons' },
    loan: { icon: LOAN_ICON_CONFIG.icon, iconFamily: LOAN_ICON_CONFIG.iconFamily },
    group: { icon: HUB_ACTION_ICONS.GROUP, iconFamily: 'Ionicons' },
    friend: { icon: HUB_ACTION_ICONS.FRIEND, iconFamily: 'Ionicons' },
    transaction: { icon: HUB_ACTION_ICONS.TRANSACTION, iconFamily: 'Ionicons' },
    'new-group': { icon: HUB_ACTION_ICONS.NEW_GROUP, iconFamily: 'Ionicons' },
    'add-friend': { icon: HUB_ACTION_ICONS.ADD_FRIEND, iconFamily: 'Ionicons' },
    'add-transaction': { icon: HUB_ACTION_ICONS.ADD_TRANSACTION, iconFamily: 'Ionicons' },
    scan: { icon: HUB_ACTION_ICONS.SCAN, iconFamily: 'Ionicons' },
    add: { icon: HUB_ACTION_ICONS.ADD_TRANSACTION, iconFamily: 'Ionicons' },
    ai: { icon: HUB_ACTION_ICONS.AI, iconFamily: 'Ionicons' },
    primary: { icon: HUB_ACTION_ICONS.AI, iconFamily: 'Ionicons' },
    custom: { icon: '', iconFamily: 'Ionicons' },
};

export const TRANSACTION_COLORS = {
    EXPENSE: colors.finance.expense,
    INCOME: colors.finance.income,
    INVESTMENT: colors.finance.investment,
    LOAN: colors.finance.loan,
    SETTLEMENT: colors.finance.settlement,
} as const;

export const TRANSACTION_BG_CLASSES = {
    EXPENSE: 'bg-expense-soft',
    INCOME: 'bg-income-soft',
    INVESTMENT: 'bg-investment-soft',
    LOAN: 'bg-loan-soft',
    SETTLEMENT: 'bg-settlement-soft',
} as const;

export const TRANSACTION_TEXT_CLASSES = {
    EXPENSE: 'text-expense',
    INCOME: 'text-income',
    INVESTMENT: 'text-investment',
    LOAN: 'text-loan',
    SETTLEMENT: 'text-settlement',
} as const;

export const TRANSACTION_BORDER_CLASSES = {
    EXPENSE: 'border-expense',
    INCOME: 'border-income',
    INVESTMENT: 'border-investment',
    LOAN: 'border-loan',
    SETTLEMENT: 'border-settlement',
} as const;

export const TRANSACTION_TYPES = {
    SETTLEMENT: 'SETTLEMENT',
    EXPENSE: 'EXPENSE',
    INCOME: 'INCOME',
    INVESTMENT: 'INVESTMENT',
    LOAN: 'LOAN',
} as const;

export const GROUP_TYPES = {
    FRIEND: 'FRIEND',
    SHARED: 'SHARED',
} as const;

export const BALANCE_STATUS_CONFIG = {
    YOU_GET: {
        text: 'you get',
        colorClass: 'text-income',
        color: colors.finance.income,
        prefix: '+',
    },
    YOU_PAY: {
        text: 'you pay',
        colorClass: 'text-expense',
        color: colors.finance.expense,
        prefix: '-',
    },
} as const;

export const ZERO_BALANCE_CONFIG = {
    text: 'Net Balance',
    subText: 'No pending dues',
} as const;

export type GroupType = keyof typeof GROUP_TYPES;
export type TransactionType = keyof typeof TRANSACTION_TYPES;

export interface LedgerLabel {
    text: string;
    subText?: string;
    color: string;
    colorClass: string;
}

/**
 * Generates user-friendly labels based on group type and net balance
 * @param groupType - Type of the group (FRIEND, EXPENSE, etc.)
 * @param netAmount - Positive means user gets back, Negative means user pays
 * @param isSettlement - Explicitly for settlement transactions
 * @param userName - Counterparty name for settlements
 */
export const getLedgerLabel = (
    groupType: string,
    netAmount: number,
    isSettlement: boolean = false,
    userName: string = 'Member'
): LedgerLabel => {
    if (isSettlement) {
        if (netAmount < 0)
            return {
                text: `You pay`,
                subText: `You paid ${userName}`,
                color: colors.finance.expense,
                colorClass: 'text-expense',
            };
        return {
            text: `You get`,
            subText: `${userName} paid you`,
            color: colors.finance.income,
            colorClass: 'text-income',
        };
    }

    // Core Balances Logic (You Get vs You Pay)
    if (netAmount > 0) {
        return {
            text: `You Get`,
            subText: 'To receive',
            color: colors.finance.income,
            colorClass: 'text-income',
        };
    } else if (netAmount < 0) {
        return {
            text: `You Pay`,
            subText: 'To give',
            color: colors.finance.expense,
            colorClass: 'text-expense',
        };
    }
    if (groupType === GROUP_TYPES.FRIEND) {
        return {
            text: 'Settled',
            subText: 'No pending dues',
            color: colors.gray[500],
            colorClass: 'text-muted-foreground',
        };
    }
    return {
        text: ZERO_BALANCE_CONFIG.text,
        subText: ZERO_BALANCE_CONFIG.subText,
        color: colors.gray[500],
        colorClass: 'text-muted-foreground',
    };
};

/**
 * Generates labels for direct 1-on-1 transactions (e.g., in Friend groups)
 * @param amIPayer - Whether the current user paid the transaction
 * @param isIncome - Whether the transaction is classified as an income
 */
export const getDirectTransactionLabel = (amIPayer: boolean, isIncome: boolean): LedgerLabel => {
    // For direct friend groups:
    // If Income: Payer (me) -> "Received" (income), Non-payer -> "Sent" (expense)
    // If Expense: Payer (me) -> "Sent" (expense), Non-payer -> "Received" (income)
    const isReceived = isIncome ? amIPayer : !amIPayer;

    if (isReceived) {
        return { text: 'Received', color: colors.finance.income, colorClass: 'text-income' };
    }
    return { text: 'Sent', color: colors.finance.expense, colorClass: 'text-expense' };
};
