import { useCallback, useMemo, useRef, useState } from 'react';
import { InfiniteData, useQueryClient } from '@tanstack/react-query';
import { toast } from '@/components/primitives/toast';
import { queryKeys } from '@/core/constants/queryKeys';
import { useAppInfiniteQuery } from '@/core/hooks/useAppQuery';
import { httpClient as apiClient } from '@/core/lib/axios';
import { logger } from '@/core/lib/logger';
import { NotificationsResponse } from '@/types/notifications';
import type { ActivityCategoryFilter } from '../utils/activityHelper';

type NotifInfiniteData = InfiniteData<{ data: NotificationsResponse; meta?: unknown }>;

export const useActivityList = (
  unreadOnly: boolean = false,
  category: ActivityCategoryFilter = 'ALL'
) => {
  const queryClient = useQueryClient();
  const inFlightIdsRef = useRef<Set<string>>(new Set());
  const isMarkingAllRef = useRef(false);
  const [isMarkingAll, setIsMarkingAll] = useState(false);

  const effectiveUnreadOnly = unreadOnly || category === 'UNREAD';
  const apiCategory = category !== 'ALL' && category !== 'UNREAD' ? category : undefined;

  const params = useMemo(() => {
    const nextParams: Record<string, string | boolean> = {};
    if (effectiveUnreadOnly) nextParams.unread_only = true;
    if (apiCategory) nextParams.category = apiCategory;
    return Object.keys(nextParams).length > 0 ? nextParams : undefined;
  }, [effectiveUnreadOnly, apiCategory]);

  const query = useAppInfiniteQuery<NotificationsResponse>({
    queryKey: queryKeys.notifications(effectiveUnreadOnly, apiCategory ?? 'ALL'),
    endpoint: '/notifications',
    apiOptions: params ? { params } : undefined,
    limit: 40,
    policy: 'list',
  });

  const notificationsList = useMemo(() => {
    return Array.isArray(query.data?.pages)
      ? query.data.pages.flatMap((page) => page?.data || [])
      : [];
  }, [query.data?.pages]);

  const loadedPageCount = Array.isArray(query.data?.pages) ? query.data.pages.length : 0;

  const applyReadIdsToCache = useCallback(
    (readIds: Set<string> | 'ALL', readAt: string) => {
      const matches = queryClient.getQueriesData<NotifInfiniteData>({
        queryKey: ['notifications'],
      });

      for (const [key, old] of matches) {
        if (!old) continue;
        const isUnreadCache = key[1] === true || key[2] === 'UNREAD';
        queryClient.setQueryData<NotifInfiniteData>(key, {
          ...old,
          pages: old.pages.map((page) => ({
            ...page,
            data: isUnreadCache
              ? page.data.filter((n) => (readIds === 'ALL' ? false : !readIds.has(n.id)))
              : page.data.map((n) =>
                  readIds === 'ALL' || readIds.has(n.id)
                    ? { ...n, read_at: n.read_at ?? readAt, is_read: true }
                    : n
                ),
          })),
        });
      }
    },
    [queryClient]
  );

  const markRead = useCallback(
    async (id: string) => {
      if (inFlightIdsRef.current.has(id)) return;
      inFlightIdsRef.current.add(id);

      try {
        await apiClient.patch(`/notifications/${id}/read`);
        applyReadIdsToCache(new Set([id]), new Date().toISOString());
      } catch (error) {
        logger.error('Error marking notification as read:', error);
        toast.error('Could not mark notification as read');
      } finally {
        inFlightIdsRef.current.delete(id);
      }
    },
    [applyReadIdsToCache]
  );

  const markAllRead = useCallback(async () => {
    if (isMarkingAllRef.current) return;
    isMarkingAllRef.current = true;
    setIsMarkingAll(true);

    try {
      const response = await apiClient.patch('/notifications/read-all');
      const payload = response.data as
        { updated_count?: number; data?: { updated_count?: number } } | undefined;
      const updatedCount = payload?.data?.updated_count ?? payload?.updated_count;

      applyReadIdsToCache('ALL', new Date().toISOString());
      if (updatedCount === 0) {
        toast.info('All notifications are already read');
      } else {
        toast.success('All notifications marked as read');
      }
    } catch (error) {
      logger.error('Error marking all as read:', error);
      toast.error('Could not mark notifications as read');
    } finally {
      isMarkingAllRef.current = false;
      setIsMarkingAll(false);
    }
  }, [applyReadIdsToCache]);

  return {
    notificationsList,
    loadedPageCount,
    isLoading: query.isLoading,
    isRefetching: query.isRefetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    hasNextPage: query.hasNextPage,
    fetchNextPage: query.fetchNextPage,
    isFetchingNextPage: query.isFetchingNextPage,
    isFetchNextPageError: query.isFetchNextPageError,
    isMarkingAll,
    markRead,
    markAllRead,
  };
};
