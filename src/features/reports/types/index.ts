export enum DateRangeOption {
  MONTH = 'month',
  THREE_MONTHS = '3_months',
  SIX_MONTHS = '6_months',
  ONE_YEAR = '1_year',
  FINANCIAL_YEAR = 'financial_year',
  ALL_TIME = 'all_time',
  CUSTOM = 'custom',
}

export type SettlementTypeFilter = 'ALL' | 'PAID' | 'RECEIVED';

export interface SimpleAttachmentResponse {
  id: string;
  url?: string;
  file_url?: string;
  is_public?: boolean;
  thumbnail_url?: string | null;
  file_name?: string | null;
  mime_type?: string | null;
  file_size?: number | null;
}

export interface FriendSettlementBreakdownItem {
  friend_id: string;
  friend_group_id?: string | null;
  friend_name: string;
  email?: string | null;
  phone?: string | null;
  avatar?: SimpleAttachmentResponse | null;
  total_received: number;
  total_paid: number;
  net_balance: number;
  settlement_count: number;
  last_settlement_date?: string | null; // ISO 8601 string
}

export interface FriendSettlementBreakdownResponse {
  range_option: DateRangeOption;
  settlement_type: SettlementTypeFilter;
  start_date?: string | null;
  end_date?: string | null;
  total_received: number;
  total_paid: number;
  net_balance: number;
  total_settlements: number;
  friends_count: number;
  currency: string;
  data: FriendSettlementBreakdownItem[];
}

export interface FriendsBreakdownQueryParams {
  range_option?: DateRangeOption;
  settlement_type?: SettlementTypeFilter;
  month?: number;
  year?: number;
  start_month?: number;
  start_year?: number;
  end_month?: number;
  end_year?: number;
  friend_id?: string;
  group_id?: string;
  search?: string;
}

export interface MonthlySummary {
  month: number;
  year: number;
  total_expense: number;
  total_income: number;
  total_investment: number;
  settlement_received: number;
  settlement_paid: number;
  total_loan?: number;
}

export interface AnalyticsResponse {
  range_option: DateRangeOption;
  data: MonthlySummary[];
}

// Group Report types
export interface GroupReportMonthlySummary extends MonthlySummary {}

export interface GroupReportResponse {
  group_id: string;
  group_name: string;
  group_type: string;
  member_count: number;
  range_option: string;
  data: GroupReportMonthlySummary[];
}

export interface GroupCategoryItem {
  category_id: string | null;
  category_ids?: string[];
  include_uncategorized?: boolean;
  category_name: string;
  total_amount: number;
  your_share: number;
  icon?: string | null;
  icon_type?: string | null;
  color?: string | null;
}

export interface GroupCategoryBreakdownResponse {
  group_id: string;
  range_option: string;
  data: GroupCategoryItem[];
}

export const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
