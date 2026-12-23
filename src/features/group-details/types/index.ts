import { GroupType, GroupItem, GroupMember, GroupDetailResponse } from '@/features/groups/types';
import { TransactionItem, TransactionsResponse } from '@/types/transactions';

export interface ImportGroupMember {
  user_id: string;
  name: string;
}

export interface ImportInitResponse {
  success: boolean;
  import_id: string;
  column_mapping_required: boolean;
  file_columns?: string[] | null;
  group_columns?: ImportGroupMember[] | null;
  suggested_mapping?: Record<string, string> | null;
  detected_format?: string | null;
  total_rows?: number | null;
  estimated_duplicates?: number | null;
  total_spend?: number | null;
  date_range?: string | null;
}

export interface ImportProcessPayload {
  mapping: Record<string, string>;
  data_type?: string;
}

export interface ImportProcessResponse {
  success: boolean;
  message: string;
}

export type ImportStep =
  'SELECT_SOURCE' | 'UPLOADING' | 'MAPPING' | 'PROCESSING' | 'SUCCESS' | 'ERROR';

export interface LedgerBreakdown {
  group_id: string;
  group_name: string;
  amount: number;
  type: string;
}

export interface FriendLedgerSummary {
  friend_id: string;
  friend_name: string;
  overall_net_balance: number;
  total_places: number;
  breakdown: LedgerBreakdown[];
  net_status: string;
}

export interface BalanceDetail {
  user_id: string;
  user_name: string;
  avatar: { url: string; id: string } | null;
  amount: number;
  status: 'YOU_GET' | 'YOU_PAY';
  currency: string;
  friend_group_id: string;
}

export interface GroupBalancesData {
  group_id: string;
  overall_status: string;
  balances: BalanceDetail[];
}

export interface LedgerBreakdownDetail {
  total_paid: number;
  total_share: number;
}

export interface GroupMemberLedger {
  user_id: string;
  name: string;
  avatar: {
    id: string;
    url: string;
    content_type: string;
  } | null;
  expense: LedgerBreakdownDetail;
  income: LedgerBreakdownDetail;
  investment: LedgerBreakdownDetail;
  total_paid?: number;
  total_share?: number;
  paid_percentage?: number;
  net_balance: number;
}

export interface GroupLedgerResponse {
  group_id: string;
  total_group_spend: number;
  total_group_income?: number;
  total_group_investment?: number;
  total_outflow?: number;
  my_total_share?: number;
  net_group_spend?: number;
  ledgers: GroupMemberLedger[];
}

export type GroupActivityCategoryFilter =
  'ALL' | 'TRANSACTIONS' | 'MEMBERS' | 'SETTINGS' | 'REMINDERS';

export interface GroupActivityActor {
  id: string;
  user_id: string;
  name: string;
  avatar?: {
    id: string;
    is_public: boolean;
    url?: string | null;
    mime_type?: string | null;
  } | null;
}

export interface GroupActivityChangeDiff {
  old?: string | number | boolean | null;
  new?: string | number | boolean | null;
}

export interface GroupActivityLogItem {
  id: string;
  group_id?: string | null;
  action: string;
  category: string;
  entity_type: string;
  entity_id: string;
  type: string;
  title: string;
  message: string;
  summary: string;
  metadata: Record<string, unknown>;
  extra_data: Record<string, unknown>;
  actor?: GroupActivityActor | null;
  created_at: string;
  read_at?: string | null;
  is_read?: boolean;
}

export {
  GroupType,
  GroupItem,
  GroupMember,
  GroupDetailResponse,
  TransactionItem,
  TransactionsResponse,
};
