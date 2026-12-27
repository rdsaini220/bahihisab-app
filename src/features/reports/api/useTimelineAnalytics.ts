import { posQueryKeys } from '@/core/constants/posQueryKeys';
import { useAppQuery } from '@/core/hooks/useAppQuery';
import type { DateRangePreset } from '@/core/utils/dateRange';

export type TimelineGranularity = 'auto' | 'day' | 'week' | 'month';
export type TimelineSort = 'date_desc' | 'date_asc' | 'sales_desc' | 'purchase_desc';
export type ApiReportRange =
  | 'today'
  | 'week'
  | 'month'
  | 'last_month'
  | 'quarter'
  | 'year'
  | 'fy'
  | 'all'
  | 'custom';

export function mapPresetToApiRange(preset: DateRangePreset): ApiReportRange {
  if (preset === '7d') return 'week';
  if (preset === '30d') return 'custom';
  if (preset === 'yesterday') return 'custom';
  return preset as ApiReportRange;
}

export interface TimelineChartPoint {
  key: string;
  label: string;
  date_from: string;
  date_to: string;
  net_sales: string;
  purchase_total: string;
  net_profit?: string | null;
}

export interface TimelineTotals {
  bill_count: number;
  gross_sales: string;
  discount_total: string;
  tax_total: string;
  returns_total: string;
  net_sales: string;
  cash_sales: string;
  upi_sales: string;
  udhar_sales: string;
  mixed_sales: string;
  purchase_count: number;
  purchase_total: string;
  purchase_returns_total: string;
  purchase_paid: string;
  purchase_due: string;
  expense_total: string;
  waste_loss: string;
  cogs?: string | null;
  gross_profit?: string | null;
  net_profit?: string | null;
  net_cashflow: string;
}

export interface TimelineRow {
  key: string;
  label: string;
  sub_label: string;
  date_from: string;
  date_to: string;
  bill_count: number;
  gross_sales: string;
  discount_total: string;
  tax_total: string;
  returns_total: string;
  net_sales: string;
  cash_total: string;
  upi_total: string;
  udhar_total: string;
  mixed_total: string;
  purchase_count: number;
  purchase_total: string;
  purchase_returns_total: string;
  purchase_paid: string;
  purchase_due: string;
  expense_total: string;
  waste_loss: string;
  cogs?: string | null;
  gross_profit?: string | null;
  net_profit?: string | null;
  net_cashflow: string;
}

export interface TimelineAnalyticsResponse {
  range_start: string;
  range_end: string;
  granularity: 'day' | 'week' | 'month';
  total_buckets: number;
  totals: TimelineTotals;
  chart_series: TimelineChartPoint[];
  rows: TimelineRow[];
}

export interface TimelineQueryParams {
  range: ApiReportRange;
  date_from?: string;
  date_to?: string;
  granularity?: TimelineGranularity;
  include_zero_days?: boolean;
  sort?: TimelineSort;
  limit?: number;
  offset?: number;
}

export function useTimelineAnalytics(params: TimelineQueryParams, enabled = true) {
  return useAppQuery<TimelineAnalyticsResponse>({
    queryKey: posQueryKeys.reports.timeline(params as unknown as Record<string, unknown>),
    endpoint: '/reports/timeline',
    apiOptions: { params },
    policy: 'realtime',
    refreshOnFocus: true,
    queryOptions: { enabled },
  });
}
