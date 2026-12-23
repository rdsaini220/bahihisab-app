import { InfiniteData, useQueryClient, QueryKey, QueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { logger } from '@/core/lib/logger';

// ✅ Types
export type ActionType = 'add' | 'update' | 'delete';

// ✅ 1. Flexible BaseItem Interface (Supports id, _id, user_id, etc. even if nullable)
export interface BaseItem {
    id?: string | number | null;
    _id?: string | number | null;
    user_id?: string | number | null;
    group_id?: string | number | null;
}

export interface CacheAction<T> {
    type: ActionType;
    queryKey: QueryKey;
    data: T | Partial<T> | string | number; // Object for Add/Update, ID/string/number for Delete
    isInfinite?: boolean;
}

type PageStructure<T> = T[] | { data?: T[]; items?: T[]; [key: string]: unknown };

// ✅ 2. Helper: Get ID safely (Checks id, _id, or falls back to string representation without crashing)
const getId = <T extends BaseItem>(item: T): string | number => {
    if (item.id !== undefined && item.id !== null) return item.id;
    if (item._id !== undefined && item._id !== null) return item._id;
    if (typeof item === 'object' && item !== null) {
        const fallback = (item as Record<string, unknown>).user_id || (item as Record<string, unknown>).group_id;
        if (fallback !== undefined && fallback !== null) return fallback as string | number;
    }
    logger.warn("updateQueryCache: Item is missing an 'id' or '_id' field", item);
    return JSON.stringify(item);
};

// ✅ Helper: Check for Infinite Data structure
function isInfiniteData<T>(data: unknown): data is InfiniteData<PageStructure<T>> {
    const obj = data as Record<string, unknown>;
    return Boolean(obj && typeof obj === 'object' && 'pages' in obj && Array.isArray(obj.pages));
}

// ✅ Helper: Extract List & Key from a Page (handles flat array or wrapped object)
function getPageListDetails<T>(page: PageStructure<T>) {
    if (Array.isArray(page)) {
        return { isArray: true, listKey: null, list: page as T[], pageObj: {} };
    }
    const pageObj = (page && typeof page === 'object') ? (page as Record<string, unknown>) : {};

    // Dynamic key discovery: verify array presence explicitly
    let listKey = 'data';
    if (Array.isArray(pageObj.data)) {
        listKey = 'data';
    } else if (Array.isArray(pageObj.items)) {
        listKey = 'items';
    } else if (Array.isArray(pageObj.records)) {
        listKey = 'records';
    }

    // Extract array safely
    const list: T[] = Array.isArray(pageObj[listKey]) ? (pageObj[listKey] as T[]) : [];

    return { isArray: false, listKey, list, pageObj };
}

/**
 * Pure function to update query cache immutably without triggering full network refetches.
 * Usable inside React components, custom hooks, and background tasks (FCM handlers).
 */
export function updateQueryCache<T extends BaseItem>(
    queryClient: QueryClient,
    action: CacheAction<T>
) {
    const { type, queryKey, data, isInfinite } = action;

    // Target ID extraction
    const targetId = (typeof data === 'object' && data !== null) ? getId(data as T) : data;

    queryClient.setQueryData(queryKey, (oldData: T[] | InfiniteData<PageStructure<T>> | undefined) => {
        // ---------------------------------------------------------
        // 🛡️ 1. EMPTY CACHE HANDLING
        // ---------------------------------------------------------
        if (!oldData) {
            // If the cache for this query does not exist yet, do not inject a partial 1-item dataset.
            // A partial fake dataset tricks React Query into considering the query complete & fresh,
            // which silences subsequent network fetches and hides all pre-existing server data.
            // Instead, schedule query invalidation so that when the screen mounts/observes, it fetches
            // the full and authentic dataset from the backend.
            setTimeout(() => {
                void queryClient.invalidateQueries({ queryKey });
            }, 0);
            return undefined;
        }

        // ---------------------------------------------------------
        // 🔄 2. INFINITE SCROLL HANDLING
        // ---------------------------------------------------------
        if (isInfiniteData<T>(oldData)) {
            if (oldData.pages.length === 0 && type === 'add') {
                return {
                    ...oldData,
                    pages: [{
                        data: [data as T],
                        meta: {
                            page: 1,
                            limit: 50,
                            total: 1,
                            totalPages: 1,
                            hasNextPage: false,
                            hasPrevPage: false
                        }
                    }]
                };
            }

            // A. Update/Delete logic on ALL pages
            const newPages = oldData.pages.map((page) => {
                const { isArray, listKey, list, pageObj } = getPageListDetails<T>(page);
                let newList = [...list];

                if (type === 'delete') {
                    newList = list.filter((item) => getId(item) !== targetId);
                } else if (type === 'update') {
                    newList = list.map((item) => {
                        if (getId(item) === targetId) {
                            return (typeof data === 'object' && data !== null && typeof item === 'object' && item !== null)
                                ? { ...item, ...data }
                                : (data as T);
                        }
                        return item;
                    });
                }

                if (isArray) return newList;
                return { ...pageObj, [listKey!]: newList };
            });

            // B. Add Logic (Prepends to First Page)
            if (type === 'add') {
                // Check if target already exists anywhere across all pages
                const exists = newPages.some(page => {
                    const { list } = getPageListDetails<T>(page);
                    return list.some(item => getId(item) === targetId);
                });

                if (!exists) {
                    if (newPages.length > 0) {
                        const firstPage = newPages[0];
                        const { isArray, listKey, list: currentList, pageObj } = getPageListDetails<T>(firstPage);
                        const updatedFirstList = [data as T, ...currentList];

                        if (isArray) {
                            newPages[0] = updatedFirstList;
                        } else {
                            const newFirstPageObj: Record<string, unknown> = {
                                ...pageObj,
                                [listKey!]: updatedFirstList
                            };
                            // Increment total count in meta if present
                            if (newFirstPageObj.meta && typeof newFirstPageObj.meta === 'object') {
                                const meta = { ...(newFirstPageObj.meta as Record<string, unknown>) };
                                if (typeof meta.total === 'number') {
                                    meta.total += 1;
                                }
                                newFirstPageObj.meta = meta;
                            }
                            newPages[0] = newFirstPageObj;
                        }
                    } else {
                        const newFirstPage: PageStructure<T> = { data: [data as T] };
                        newPages.push(newFirstPage);
                    }
                }
            }

            return { ...oldData, pages: newPages };
        }

        // ---------------------------------------------------------
        // 📄 3. FLAT LIST HANDLING (Handles both Array and wrapped Objects)
        // ---------------------------------------------------------
        const { isArray, listKey, list, pageObj } = getPageListDetails<T>(oldData as PageStructure<T>);
        let newList = [...list];

        switch (type) {
            case 'add':
                const exists = list.some(item => getId(item) === targetId);
                if (exists) return oldData;
                newList = [data as T, ...list];
                break;

            case 'update':
                newList = list.map((item) => {
                    if (getId(item) === targetId) {
                        return (typeof data === 'object' && data !== null && typeof item === 'object' && item !== null)
                            ? { ...item, ...data }
                            : (data as T);
                    }
                    return item;
                });
                break;

            case 'delete':
                newList = list.filter((item) => getId(item) !== targetId);
                break;
        }

        if (isArray) return newList;
        return { ...pageObj, [listKey!]: newList };
    });
}

/**
 * 🔄 4. Automated Optimistic Mutation Engine with Snapshot & Automatic Error Rollback.
 */
export interface OptimisticMutationOptions<TItem extends BaseItem> {
    queryKey: QueryKey;
    action: CacheAction<TItem>;
    mutationFn: () => Promise<unknown>;
    onSuccess?: (data: unknown) => void;
    onError?: (error: unknown) => void;
}

export async function executeOptimisticMutation<TItem extends BaseItem>(
    queryClient: QueryClient,
    options: OptimisticMutationOptions<TItem>
) {
    const { queryKey, action, mutationFn, onSuccess, onError } = options;

    // 1. Cancel in-flight queries so they don't overwrite optimistic state
    await queryClient.cancelQueries({ queryKey });

    // 2. Snapshot previous value for rollback on failure
    const previousSnapshot = queryClient.getQueryData(queryKey);

    // 3. Perform optimistic cache update
    updateQueryCache(queryClient, action);

    try {
        const result = await mutationFn();
        if (onSuccess) onSuccess(result);
        return result;
    } catch (err) {
        // 4. Rollback on Error
        if (previousSnapshot !== undefined) {
            queryClient.setQueryData(queryKey, previousSnapshot);
        }
        if (onError) onError(err);
        throw err;
    } finally {
        // 5. Always refetch active queries to ensure synchronization with server state
        void queryClient.invalidateQueries({ queryKey, refetchType: 'active' });
    }
}

export const useAppQClient = () => {
    const queryClient = useQueryClient();

    const updateCache = useCallback(<T extends BaseItem>(action: CacheAction<T>) => {
        updateQueryCache(queryClient, action);
    }, [queryClient]);

    const optimisticMutation = useCallback(<T extends BaseItem>(options: OptimisticMutationOptions<T>) => {
        return executeOptimisticMutation(queryClient, options);
    }, [queryClient]);

    const invalidateCache = useCallback((queryKey: QueryKey, options?: { refetchType?: 'active' | 'all' | 'none' }) => {
        queryClient.invalidateQueries({
            queryKey,
            refetchType: options?.refetchType ?? 'active',
        });
    }, [queryClient]);

    const removeCache = useCallback((queryKey: QueryKey) => {
        queryClient.removeQueries({ queryKey });
    }, [queryClient]);

    return {
        updateCache,
        optimisticMutation,
        invalidateCache,
        removeCache,
        queryClient,
    };
};
