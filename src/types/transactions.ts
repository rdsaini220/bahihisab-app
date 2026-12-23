import { ImageResponse } from "./common";

export interface Payer {
    user_id: string;
    amount: number;
    name: string;
}

export interface SplitDetail {
    user_id: string;
    owed_amount: number;
    percentage: number;
    split_method: 'EQUAL' | 'EXACT' | 'PERCENTAGE' | 'SHARES' | 'ADJUSTMENT';
    name: string;
}

export interface PayerDetail extends Payer {
    avatar: ImageResponse | null;
    avatar_attachment_id: string | null;
    image: string | null;
}

export interface SplitPersonDetail extends Omit<SplitDetail, 'percentage'> {
    percentage: number | null;
    avatar: ImageResponse | null;
    avatar_attachment_id: string | null;
    image: string | null;
}

export interface TransactionDetail {
    id: string;
    title: string;
    description: string;
    amount: number;
    currency: string;
    date: string;
    category: string;
    category_icon?: string;
    category_icon_type?: string;
    group_id: string;
    group_name: string;
    group_type: 'SHARED' | 'FRIEND';
    created_by: string;
    transaction_type: 'EXPENSE' | 'INCOME' | 'INVESTMENT' | 'SETTLEMENT';
    payment_method: string;
    paid_by: PayerDetail[];
    split_details: SplitPersonDetail[];
    attachments: ImageResponse[];
    created_at: string;
    updated_at: string;
}

export interface TransactionItem {
    id: string;
    title: string;
    description: string;
    amount: number;
    currency: string;
    date: string;
    category: string;
    category_icon?: string;
    category_icon_type?: string;
    group_id: string;
    group_name: string;
    group_type: 'SHARED' | 'FRIEND';
    created_by: string;
    transaction_type: 'EXPENSE' | 'INCOME' | 'INVESTMENT' | 'SETTLEMENT';
    payment_method: string;
    paid_by: Payer[];
    split_details: SplitDetail[];
    attachment_ids?: string[];
    created_at: string;
    updated_at: string;
}

export type TransactionsResponse = TransactionItem[];
