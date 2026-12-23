import { ApiResponse, PaginationMeta } from '@/types/common';

export type ReminderStatus = 'PENDING' | 'PAID' | 'OVERDUE';

export type ReminderDirection = 'ALL' | 'TO_PAY' | 'TO_RECEIVE';

export interface DebtReminderUserSummary {
  id: string;
  name: string;
}

export interface DebtReminder {
  id: string;
  group_id?: string | null;
  group_name?: string | null;
  from_user_id: string;
  from_user_name?: string | null;
  from_user?: DebtReminderUserSummary | null;
  to_user_id: string;
  to_user_name?: string | null;
  to_user?: DebtReminderUserSummary | null;
  amount: number;
  settled_amount?: number | null;
  due_date?: string | null;
  reminder_date: string;
  status: ReminderStatus;
  is_overdue?: boolean;
  notification_sent: boolean;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface DebtReminderCreatePayload {
  group_id?: string | null;
  from_user_id: string;
  to_user_id: string;
  amount: number;
  settled_amount?: number | null;
  due_date?: string | null;
  reminder_date: string;
  status?: ReminderStatus;
  notification_sent?: boolean;
}

export interface DebtReminderUpdatePayload {
  amount?: number;
  settled_amount?: number | null;
  due_date?: string | null;
  reminder_date?: string;
  status?: ReminderStatus;
  notification_sent?: boolean;
}

export interface DebtReminderSummary {
  pending_count: number;
  overdue_count: number;
  upcoming_count: number;
  paid_count: number;
  total_to_pay: number;
  total_to_receive: number;
  net_balance?: number;
}

export interface DebtReminderListFilters {
  status?: ReminderStatus;
  direction?: ReminderDirection;
  groupId?: string;
  includeOverdue?: boolean;
  upcomingOnly?: boolean;
  month?: number;
  year?: number;
  enabled?: boolean;
}

export interface PaginatedResponse<T> {
  items: T[];
  meta?: PaginationMeta;
}

export type { ApiResponse };
