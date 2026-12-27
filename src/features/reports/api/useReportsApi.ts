import { posQueryKeys } from '@/core/constants/posQueryKeys';
import { useAppQuery } from '@/core/hooks/useAppQuery';
import type { GstSummary, SalesSummary } from '@/types/pos';

export type ReportRange = 'today' | 'week' | 'month';

export interface TopProductItem {
  product_id: string;
  name: string;
  qty_sold: string;
  revenue: string;
}

export function useSalesSummary(range: ReportRange = 'today', enabled = true) {
  return useAppQuery<SalesSummary>({
    queryKey: posQueryKeys.reports.summary(range),
    endpoint: '/reports/summary',
    apiOptions: { params: { range } },
    policy: 'realtime',
    queryOptions: { enabled },
  });
}

export function useTopProducts(range: ReportRange = 'month', enabled = true) {
  return useAppQuery<TopProductItem[]>({
    queryKey: posQueryKeys.reports.topProducts(range),
    endpoint: '/reports/top-products',
    apiOptions: { params: { range } },
    policy: 'list',
    queryOptions: { enabled },
  });
}

export interface InsightTopSellingItem {
  product_id?: string | null;
  name: string;
  qty_sold: string;
  revenue: string;
  profit: string;
  margin_pct: string;
}

export interface InsightLowDemandItem {
  product_id: string;
  name: string;
  qty_sold_30d: string;
  stock_qty: string;
  stuck_stock_value: string;
}

export interface AgingBucketBreakdown {
  bucket_0_7: string;
  bucket_8_30: string;
  bucket_31_60: string;
  bucket_60_plus: string;
}

export interface SmartInsightsResponse {
  generated_at: string;
  top_selling: InsightTopSellingItem[];
  low_demand: InsightLowDemandItem[];
  aging_buckets: {
    customers: AgingBucketBreakdown;
    suppliers: AgingBucketBreakdown;
  };
}

export function useGstSummary(range: ReportRange = 'month', enabled = true) {
  return useAppQuery<GstSummary>({
    queryKey: posQueryKeys.reports.gstSummary(range),
    endpoint: '/reports/gst-summary',
    apiOptions: { params: { range } },
    policy: 'list',
    queryOptions: { enabled },
  });
}

export function useSmartInsights(enabled = true) {
  return useAppQuery<SmartInsightsResponse>({
    queryKey: posQueryKeys.reports.insights,
    endpoint: '/reports/insights',
    policy: 'realtime',
    queryOptions: { enabled },
  });
}
