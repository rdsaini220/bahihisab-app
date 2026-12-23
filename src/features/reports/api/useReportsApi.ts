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

export function useSalesSummary(range: ReportRange = 'today') {
  return useAppQuery<SalesSummary>({
    queryKey: posQueryKeys.reports.summary(range),
    endpoint: '/reports/summary',
    apiOptions: { params: { range } },
    policy: 'realtime',
  });
}

export function useTopProducts(range: ReportRange = 'month') {
  return useAppQuery<TopProductItem[]>({
    queryKey: posQueryKeys.reports.topProducts(range),
    endpoint: '/reports/top-products',
    apiOptions: { params: { range } },
    policy: 'list',
  });
}

export function useGstSummary(range: ReportRange = 'month') {
  return useAppQuery<GstSummary>({
    queryKey: posQueryKeys.reports.gstSummary(range),
    endpoint: '/reports/gst-summary',
    apiOptions: { params: { range } },
    policy: 'list',
  });
}
