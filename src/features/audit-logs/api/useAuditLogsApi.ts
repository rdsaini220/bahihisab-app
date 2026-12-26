import { useAppQuery } from '@/core/hooks/useAppQuery';
import { useShopStore } from '@/core/store/shop.store';

export interface ShopAuditLogItem {
  id: string;
  shop_id?: string | null;
  user_id: string;
  event_category: string;
  action: string;
  entity_type: string;
  entity_id: string;
  actor_name?: string | null;
  actor_role?: string | null;
  summary?: string | null;
  before_state?: Record<string, unknown> | null;
  after_state?: Record<string, unknown> | null;
  metadata?: Record<string, unknown> | null;
  created_at?: string | null;
}

export interface ShopAuditLogListResponse {
  items: ShopAuditLogItem[];
  total: number;
}

export interface AuditLogFilters {
  category?: string;
  search?: string;
  entity_id?: string;
  limit?: number;
  offset?: number;
}

export const useShopAuditLogs = (filters: AuditLogFilters = {}) => {
  const shopId = useShopStore((s) => s.activeShop?.id);
  const category = filters.category && filters.category !== 'ALL' ? filters.category : undefined;
  const search = filters.search?.trim() || undefined;

  return useAppQuery<ShopAuditLogListResponse>({
    queryKey: ['pos', 'audit-logs', shopId, category ?? 'ALL', search ?? '', filters.entity_id ?? ''],
    endpoint: '/shops/me/activity-logs',
    apiOptions: {
      params: {
        ...(category ? { category } : {}),
        ...(search ? { search } : {}),
        ...(filters.entity_id ? { entity_id: filters.entity_id } : {}),
        limit: filters.limit ?? 50,
        offset: filters.offset ?? 0,
      },
    },
    policy: 'list',
    queryOptions: {
      enabled: Boolean(shopId),
    },
  });
};
