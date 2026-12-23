import { ImageResponse } from '@/types/common';

export enum GroupType {
    FRIEND = 'FRIEND',
    SHARED = 'SHARED',
}

export interface GroupItem {
    id: string;
    name: string;
    description: string;
    avatar: ImageResponse | null;
    group_type: GroupType;
    currency: string;
    organization_id: string | null;
    friend_phone?: string | null;
    display_title?: string | null;
    display_subtitle?: string | null;
    total_group_spend: number;
    total_group_income?: number;
    total_group_investment?: number;
    net_group_spend?: number;
    net_group_balance?: number;
    total_members: number;
    my_net_balance: number;
    my_share?: number;
    overall_net_balance?: number | null;
    overall_net_status?: string | null;
    primary_flow?: 'INCOME' | 'INVESTMENT' | 'EXPENSE' | 'MIXED' | 'SETTLEMENT' | string;
    display_amount?: number;
    display_label?: string;
    display_variant?: 'income' | 'investment' | 'expense' | 'default' | string;
    created_at: string;
    updated_at: string;
    members?: GroupMember[];
}

export interface MyGroupItem {
    id: string;
    name: string;
    avatar: ImageResponse | null;
    group_type: GroupType;
    total_members: number;
    members?: GroupMember[];
    display_title?: string | null;
    display_subtitle?: string | null;
}

export type GroupsResponse = GroupItem[];

export interface GroupMember {
    user_id: string;
    role: string;
    joined_at: string | null;
    name: string | null;
    avatar: ImageResponse | null;
    phone_number: string | null;
    is_active?: boolean;
    left_at?: string | null;
    left_reason?: string | null;
    is_hidden?: boolean;
    is_deleted?: boolean;
}

export interface GroupDetailResponse {
    id: string;
    name: string;
    description: string;
    avatar: ImageResponse | null;
    group_type: GroupType;
    currency: string;
    organization_id: string | null;
    friend_phone?: string | null;
    display_title?: string | null;
    display_subtitle?: string | null;
    total_group_spend: number;
    total_group_income?: number;
    total_group_investment?: number;
    net_group_spend?: number;
    net_group_balance?: number;
    total_members: number;
    my_net_balance: number;
    my_share?: number;
    overall_net_balance?: number | null;
    overall_net_status?: string | null;
    primary_flow?: 'INCOME' | 'INVESTMENT' | 'EXPENSE' | 'MIXED' | 'SETTLEMENT' | string;
    display_amount?: number;
    display_label?: string;
    display_variant?: 'income' | 'investment' | 'expense' | 'default' | string;
    created_at: string;
    updated_at: string;
    members: GroupMember[];
}
