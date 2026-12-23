import { Ionicons } from '@expo/vector-icons';
import { TRANSACTION_ICONS } from '@/core/constants/ledgerConfig';

export const PAYMENT_METHODS_VALUES = [
    "CASH",
    "UPI",
    "CREDIT_CARD",
    "DEBIT_CARD",
    "NET_BANKING",
    "WALLET",
    "OTHER"
] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS_VALUES)[number];

export const PAYMENT_METHODS: { value: PaymentMethod; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
    { value: "CASH", label: "Cash", icon: "cash-outline" },
    { value: "UPI", label: "UPI", icon: "scan-outline" },
    { value: "CREDIT_CARD", label: "Credit Card", icon: "card-outline" },
    { value: "DEBIT_CARD", label: "Debit Card", icon: "card-outline" },
    { value: "NET_BANKING", label: "Net Banking", icon: "business-outline" },
    { value: "WALLET", label: "Wallet", icon: "wallet-outline" },
    { value: "OTHER", label: "Other", icon: "grid-outline" }
];

export const TRANSACTION_TYPE_VALUES = [
    "EXPENSE",
    "INCOME",
    "INVESTMENT",
    "SETTLEMENT"
] as const;

export type TransactionType = (typeof TRANSACTION_TYPE_VALUES)[number];

export const TRANSACTION_TYPE: { value: TransactionType; label: string; icon: string }[] = [
    { value: "EXPENSE", label: "Expense", icon: TRANSACTION_ICONS.EXPENSE },
    { value: "INCOME", label: "Income", icon: TRANSACTION_ICONS.INCOME },
    { value: "INVESTMENT", label: "Investment", icon: TRANSACTION_ICONS.INVESTMENT },
    { value: "SETTLEMENT", label: "Settlement", icon: TRANSACTION_ICONS.SETTLEMENT }
];

// ✅ 1. Data Type Definition
export interface SelectOption {
    label: string;
    value: string;
    icon?: string;
}

export const GROUP_TRANSACTION_RULES: Record<string, TransactionType[]> = {
    SHARED: ["EXPENSE", "INCOME", "INVESTMENT", "SETTLEMENT"],
    FRIEND: ["SETTLEMENT", "EXPENSE"],
};

export const TRANSACTION_DESCRIPTION_PLACEHOLDERS: Record<string, string> = {
    EXPENSE: "e.g. Dinner, Grocery, Taxi...",
    INCOME: "e.g. Salary, Freelance, Bonus...",
    INVESTMENT: "e.g. Stocks, Mutual Funds, Gold...",
    SETTLEMENT: "e.g. Settle up, UPI, Cash...",
};
