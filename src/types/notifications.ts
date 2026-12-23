// ─────────────────────────────────────────────
// Notification Types — matches backend API spec
// ─────────────────────────────────────────────

export type NotificationType =
    | 'TRANSACTION_CREATED'
    | 'TRANSACTION_UPDATED'
    | 'TRANSACTION_DELETED'
    | 'SETTLEMENT_CREATED'
    | 'GROUP_CREATED'
    | 'GROUP_UPDATED'
    | 'GROUP_DELETED'
    | 'MEMBER_ADDED'
    | 'MEMBER_REMOVED'
    | 'BUDGET_EXCEEDED'
    | 'PAYMENT_REMINDER'
    | 'SYSTEM_BROADCAST'
    | 'APP_UPDATE'
    | 'FEATURE_ANNOUNCEMENT'
    | 'SYSTEM_ALERT'
    | (string & {});

// ── Per-type metadata shapes ──────────────────

export interface TransactionCreatedMeta {
    notification_type: 'TRANSACTION_CREATED';
    transaction_id: string;
    group_id: string;
    group_name: string;
    transaction_type: 'EXPENSE' | 'INCOME' | 'INVESTMENT' | 'LOAN' | 'OTHER';
    new_amount?: number;
    amount?: number;
    paid_by?: string | { id: string; name: string };
    paid_by_id?: string;
    entity_id?: string;
    share?: number;
    overall_status?: string;
    title?: string;
}

export interface TransactionUpdatedMeta {
    notification_type: 'TRANSACTION_UPDATED';
    transaction_id: string;
    group_id: string;
    group_name: string;
    transaction_type: 'EXPENSE' | 'INCOME' | 'INVESTMENT' | 'LOAN' | 'OTHER';
    old_amount?: number;
    new_amount?: number;
    amount?: number;
    paid_by?: string | { id: string; name: string };
    paid_by_id?: string;
    entity_id?: string;
    title?: string;
}

export interface TransactionDeletedMeta {
    notification_type: 'TRANSACTION_DELETED';
    transaction_id: string;
    group_id: string;
    group_name: string;
    transaction_type: 'EXPENSE' | 'INCOME' | 'INVESTMENT' | 'LOAN' | 'OTHER';
    new_amount?: number;
    amount?: number;
    entity_id?: string;
    title?: string;
}

export interface SettlementCreatedMeta {
    notification_type: 'SETTLEMENT_CREATED';
    settlement_id?: string;
    transaction_id?: string;
    entity_id: string;
    group_id: string;
    group_name: string;
    group_type?: string;
    amount: number;
    currency?: string;
    paid_by: string | { id: string; name: string };
    paid_by_id?: string;
    paid_to?: string | { id: string; name: string };
    paid_to_id?: string;
    title?: string;
    pathname?: string;
    old_amount?: number | null;
    transaction_type?: 'SETTLEMENT';
    params?: {
        groupId?: string;
    };
}

export interface GroupCreatedMeta {
    notification_type: 'GROUP_CREATED';
    group_id: string;
    group_name: string;
    group_type: string;
    created_by: string;
    member_count: number;
    entity_id: string;
}

export interface GroupUpdatedMeta {
    notification_type: 'GROUP_UPDATED';
    group_id: string;
    group_name: string;
    group_type: string;
    updated_by: string;
    member_count: number;
    entity_id: string;
}

export interface GroupDeletedMeta {
    notification_type: 'GROUP_DELETED';
    group_id: string;
    group_name: string;
    group_type: string;
    deleted_by: string;
    entity_id: string;
}

export interface MemberAddedMeta {
    notification_type: 'MEMBER_ADDED';
    group_id: string;
    group_name: string;
    group_type: string;
    added_by: string;
    member_name: string;
    member_id: string;
    member_count: number;
    entity_id: string;
}

export interface MemberRemovedMeta {
    notification_type: 'MEMBER_REMOVED';
    group_id: string;
    group_name: string;
    group_type: string;
    removed_by: string;
    member_name: string;
    member_id: string;
    entity_id: string;
}

export interface SystemBroadcastMeta {
    notification_type?: string;
    broadcast?: boolean;
    target_audience?: string;
    action_url?: string;
    version?: string;
    [key: string]: unknown;
}

export type NotificationMetadata =
    | TransactionCreatedMeta
    | TransactionUpdatedMeta
    | TransactionDeletedMeta
    | SettlementCreatedMeta
    | GroupCreatedMeta
    | GroupUpdatedMeta
    | GroupDeletedMeta
    | MemberAddedMeta
    | MemberRemovedMeta
    | SystemBroadcastMeta
    | { notification_type: 'BUDGET_EXCEEDED'; [key: string]: unknown }
    | { notification_type: 'PAYMENT_REMINDER'; [key: string]: unknown }
    | Record<string, unknown>;

// ── Main Notification Object ──────────────────

export interface Actor {
    id: string;
    name: string;
}

export interface NotificationItem {
    id: string;
    type: NotificationType;
    title: string;
    message: string;
    metadata: NotificationMetadata;
    created_at: string; // ISO 8601
    read_at: string | null; // null = unread
    actor?: Actor;
    actor_name?: string;
    is_read?: boolean;
}

export type NotificationsResponse = NotificationItem[];
