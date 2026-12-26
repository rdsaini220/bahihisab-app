import { useCallback } from 'react';
import { httpClient as apiClient } from '@/core/lib/axios';
import { toast } from '@/components/primitives/toast';
import {
  InfiniteData,
  MutateOptions,
  QueryKey,
  useInfiniteQuery,
  UseInfiniteQueryOptions,
  useMutation,
  UseMutationOptions,
  useQuery,
  UseQueryOptions,
  useQueryClient,
} from '@tanstack/react-query';
import { AxiosError, AxiosRequestConfig, isAxiosError, isCancel } from 'axios';
import {
  assertCurrentSession,
  getSessionGeneration,
  isCurrentSession,
} from '@/core/session/sessionGeneration';
import { ApiResponse, PaginationMeta } from '@/types/common';
import { logger } from '@/core/lib/logger';
import { useAuthStore } from '@/core/store/auth.store';
import {
  getQueryPolicyOptions,
  shouldRefreshOnFocus,
  type QueryPolicy,
} from '@/core/config/queryPolicies';
import { useRefreshOnFocus } from '@/core/hooks/useRefreshOnFocus';
import { generateIdempotencyKey } from '@/core/utils/idempotency';
import {
  isUpgradeRequiredError,
  useUpgradePromptStore,
} from '@/core/store/upgradePrompt.store';

const getErrorMessage = (error: unknown): string => {
  const axiosError = error as AxiosError<{ message?: string; error?: unknown }>;
  const data = axiosError.response?.data;

  if (data?.error && Array.isArray(data.error) && data.error.length > 0) {
    // Validation Errors
    const errors = data.error as { field: string; message: string }[];
    const firstError = errors[0];
    return `${firstError.field}: ${firstError.message}`;
  }

  let rawMessage = data?.message || axiosError.message || 'Something went wrong';

  // Attempt to extract inner message from python-style dict strings
  // Example: "Error code: 401 - {'error': {'message': 'Invalid API Key', 'type': '...'}}"
  if (typeof rawMessage === 'string' && rawMessage.includes("{'error':")) {
    const match = rawMessage.match(/'message':\s*'([^']+)'/);
    if (match && match[1]) {
      return match[1];
    }
  }

  return rawMessage;
};

// --------------------------------------------------------------
// 🔍 1. useAppQuery (GET Requests)
// --------------------------------------------------------------
interface UseAppQueryOptions<TData> {
  queryKey: QueryKey;
  endpoint: string;
  apiOptions?: AxiosRequestConfig;
  queryOptions?: Omit<UseQueryOptions<TData, Error>, 'queryKey' | 'queryFn'>;
  showErrorToast?: boolean;
  requireAuth?: boolean;
  /** Caching Policy: 'list' (default 30s), 'detail' (45s), 'static' (1h), 'realtime' (0s) */
  policy?: QueryPolicy;
  /** Refetch on screen re-focus (tabs/back navigation). Defaults from policy. */
  refreshOnFocus?: boolean;
}

export function useAppQuery<TData = unknown>(opts: UseAppQueryOptions<TData>) {
  const {
    queryKey,
    endpoint,
    apiOptions,
    queryOptions,
    showErrorToast = false,
    requireAuth = true,
    policy = 'list',
    refreshOnFocus,
  } = opts;

  const token = useAuthStore((state) => state.userToken);
  const policyOptions = getQueryPolicyOptions(policy);

  const queryEnabled = queryOptions?.enabled;
  const isQueryEnabled = requireAuth ? queryEnabled !== false && !!token : queryEnabled !== false;

  const focusEnabled = (refreshOnFocus ?? shouldRefreshOnFocus(policy)) && isQueryEnabled;

  const query = useQuery<TData, Error>({
    queryKey,
    retry: false,
    staleTime: policyOptions.staleTime,
    gcTime: policyOptions.gcTime,
    refetchOnMount: policyOptions.refetchOnMount,
    refetchOnWindowFocus: policyOptions.refetchOnWindowFocus,
    refetchOnReconnect: policyOptions.refetchOnReconnect,
    ...queryOptions,
    enabled: isQueryEnabled,
    queryFn: async ({ signal }) => {
      try {
        const response = await apiClient.get<ApiResponse<TData>>(endpoint, {
          ...apiOptions,
          signal,
        });
        const resData = response.data;

        if (!resData.success) {
          throw new Error(resData.message || 'Request failed logically');
        }
        return resData.data;
      } catch (error: unknown) {
        const axiosError = error as AxiosError;
        if (
          apiClient.defaults &&
          (axiosError?.name === 'CanceledError' || axiosError?.message === 'canceled')
        ) {
          throw error;
        }
        const msg = getErrorMessage(error);
        logger.info('Error in useAppQuery', msg);

        const upgradeCheck = isUpgradeRequiredError(error);
        if (upgradeCheck.isUpgrade) {
          useUpgradePromptStore.getState().open(msg, upgradeCheck.code);
        } else if (showErrorToast) {
          toast.error(msg);
        }
        throw new Error(msg);
      }
    },
  });

  useRefreshOnFocus({
    queryKey,
    refetch: query.refetch,
    enabled: focusEnabled,
    staleTime:
      typeof queryOptions?.staleTime === 'number'
        ? queryOptions.staleTime
        : policyOptions.staleTime,
  });

  return query;
}

// --------------------------------------------------------------
// 🔥 2. useAppMutation (POST, PUT, DELETE)
// --------------------------------------------------------------
interface OptimisticUpdateConfig<TVariables> {
  queryKey: QueryKey | ((variables: TVariables) => QueryKey);
  updater: (oldData: unknown, variables: TVariables) => unknown;
}

interface UseAppMutationOptions<TData, TVariables, TContext> {
  endpoint?: string | ((variables: TVariables) => string);
  method?: 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  mutationOptions?: Omit<UseMutationOptions<TData, Error, TVariables, TContext>, 'mutationFn'>;
  showErrorToast?: boolean;
  showSuccessToast?: boolean;
  successMessage?: string;
  /** Query keys to invalidate on successful mutation */
  invalidateKeys?: QueryKey[];
  /** Custom headers or enable automatic Idempotency-Key generation for non-idempotent operations */
  idempotent?: boolean | ((variables: TVariables) => string);
  /** Optimistic UI update config with automatic rollback on failure */
  optimisticUpdate?: OptimisticUpdateConfig<TVariables>;
}

interface SessionVariables<T> {
  variables: T;
  generation: number;
}

interface MutationSnapshot<T> {
  queryKey?: QueryKey;
  previousData?: unknown;
  userContext: T | undefined;
}

export function useAppMutation<TData = unknown, TVariables = unknown, TContext = unknown>(
  opts: UseAppMutationOptions<TData, TVariables, TContext> = {}
) {
  const {
    endpoint,
    method = 'POST',
    mutationOptions,
    showErrorToast = false,
    showSuccessToast = false,
    successMessage,
    invalidateKeys,
    idempotent = false,
    optimisticUpdate,
  } = opts;
  const queryClient = useQueryClient();
  // Old screen closures must not start requests in a subsequent account.
  const generation = getSessionGeneration();
  const mutation = useMutation<
    TData,
    Error,
    SessionVariables<TVariables>,
    MutationSnapshot<TContext>
  >({
    ...mutationOptions,
    onMutate: async (input, context) => {
      assertCurrentSession(input.generation);
      let snapshot: Omit<MutationSnapshot<TContext>, 'userContext'> = {};
      if (optimisticUpdate) {
        const key =
          typeof optimisticUpdate.queryKey === 'function'
            ? optimisticUpdate.queryKey(input.variables)
            : optimisticUpdate.queryKey;
        await queryClient.cancelQueries({ queryKey: key });
        assertCurrentSession(input.generation);
        const previousData = queryClient.getQueryData(key);
        queryClient.setQueryData(key, (old: unknown) =>
          optimisticUpdate.updater(old, input.variables)
        );
        snapshot = { queryKey: key, previousData };
      }
      const userContext = await mutationOptions?.onMutate?.(input.variables, context);
      assertCurrentSession(input.generation);
      return { ...snapshot, userContext };
    },
    mutationFn: async (input) => {
      assertCurrentSession(input.generation);
      try {
        const finalEndpoint = typeof endpoint === 'function' ? endpoint(input.variables) : endpoint;
        if (!finalEndpoint) throw new Error('Endpoint is required');
        const headers: Record<string, string> = {};
        if (idempotent) {
          headers['Idempotency-Key'] =
            typeof idempotent === 'function'
              ? idempotent(input.variables)
              : generateIdempotencyKey();
        }
        const response = await apiClient.request<ApiResponse<TData>>({
          url: finalEndpoint,
          method,
          data: input.variables,
          headers,
          _sessionGeneration: input.generation,
        });
        assertCurrentSession(input.generation);
        if (!response.data.success) throw new Error(response.data.message || 'Action failed');
        if (showSuccessToast)
          toast.success(successMessage || response.data.message || 'Operation successful');
        return response.data.data;
      } catch (error: unknown) {
        assertCurrentSession(input.generation);
        if (isCancel(error)) throw error;
        const msg = getErrorMessage(error);
        logger.info('Error in useAppMutation', msg);
        const upgradeCheck = isUpgradeRequiredError(error);
        if (upgradeCheck.isUpgrade) {
          useUpgradePromptStore.getState().open(msg, upgradeCheck.code);
        } else if (showErrorToast) {
          toast.error(msg);
        }
        const customError = new Error(msg) as Error & {
          response?: unknown;
          status?: number;
          code?: string;
        };
        if (isAxiosError(error)) {
          customError.response = error.response;
          customError.status = error.response?.status;
          customError.code = upgradeCheck.code;
        }
        throw customError;
      }
    },
    onError: (error, input, snapshot, context) => {
      if (!isCurrentSession(input.generation)) return;
      if (snapshot?.queryKey && snapshot.previousData !== undefined) {
        queryClient.setQueryData(snapshot.queryKey, snapshot.previousData);
      }
      return mutationOptions?.onError?.(error, input.variables, snapshot?.userContext, context);
    },
    onSuccess: (data, input, snapshot, context) => {
      if (!isCurrentSession(input.generation)) return;
      invalidateKeys?.forEach((key) => void queryClient.invalidateQueries({ queryKey: key }));
      return mutationOptions?.onSuccess?.(
        data,
        input.variables,
        snapshot?.userContext as TContext,
        context
      );
    },
    onSettled: (data, error, input, snapshot, context) => {
      if (!isCurrentSession(input.generation)) return;
      if (snapshot?.queryKey) void queryClient.invalidateQueries({ queryKey: snapshot.queryKey });
      return mutationOptions?.onSettled?.(
        data,
        error,
        input.variables,
        snapshot?.userContext,
        context
      );
    },
  });

  const callbacks = useCallback(
    (
      options?: MutateOptions<TData, Error, TVariables, TContext>
    ): MutateOptions<TData, Error, SessionVariables<TVariables>, MutationSnapshot<TContext>> => ({
      onSuccess: (data, input, snapshot, context) => {
        if (isCurrentSession(input.generation))
          options?.onSuccess?.(data, input.variables, snapshot?.userContext, context);
      },
      onError: (error, input, snapshot, context) => {
        if (isCurrentSession(input.generation))
          options?.onError?.(error, input.variables, snapshot?.userContext, context);
      },
      onSettled: (data, error, input, snapshot, context) => {
        if (isCurrentSession(input.generation))
          options?.onSettled?.(data, error, input.variables, snapshot?.userContext, context);
      },
    }),
    []
  );

  const { mutate: rqMutate, mutateAsync: rqMutateAsync } = mutation;

  const mutate = useCallback(
    (variables: TVariables, options?: MutateOptions<TData, Error, TVariables, TContext>) => {
      rqMutate({ variables, generation }, callbacks(options));
    },
    [rqMutate, generation, callbacks]
  );

  const mutateAsync = useCallback(
    async (variables: TVariables, options?: MutateOptions<TData, Error, TVariables, TContext>) => {
      const data = await rqMutateAsync({ variables, generation }, callbacks(options));
      assertCurrentSession(generation);
      return data;
    },
    [rqMutateAsync, generation, callbacks]
  );

  return {
    ...mutation,
    variables: mutation.variables?.variables,
    mutate,
    mutateAsync,
  };
}

// --------------------------------------------------------------
// ♾️ 3. useAppInfiniteQuery (Pagination/Load More with Cursor Support)
// --------------------------------------------------------------
export interface InfinitePageParam {
  page: number;
  cursor?: string | null;
}

export type PageParamType = number | InfinitePageParam;

/**
 * Shared pagination param resolver for both `useAppInfiniteQuery` and
 * `queryClient.prefetchInfiniteQuery`, ensuring prefetched caches preserve
 * cursor/offset pagination contracts.
 */
export function createInfiniteNextPageParam<TData>(limit: number) {
  return (
    lastPage: { data: TData; meta?: PaginationMeta } | undefined,
    allPages: { data: TData; meta?: PaginationMeta }[],
    lastPageParam: PageParamType
  ): PageParamType | undefined => {
    if (!lastPage) return undefined;

    const meta = lastPage.meta;
    if (meta) {
      // 1. Keyset Cursor Pagination (Fastest O(1) database index pagination)
      if (meta.nextCursor) {
        return {
          cursor: meta.nextCursor,
          page: (meta.page ?? 1) + 1,
        };
      }
      // 2. hasNextPage boolean with page offset fallback
      if (meta.hasNextPage && meta.page != null) {
        return {
          cursor: null,
          page: meta.page + 1,
        };
      }
      // 3. totalPages calculation
      if (meta.page != null && meta.totalPages != null && meta.page < meta.totalPages) {
        return {
          cursor: null,
          page: meta.page + 1,
        };
      }
      return undefined;
    }

    // 4. Fallback for raw arrays
    if (Array.isArray(lastPage.data)) {
      const currentPage =
        typeof lastPageParam === 'number'
          ? lastPageParam
          : (lastPageParam?.page ?? allPages.length);
      const nextPageNumber = currentPage + 1;
      return lastPage.data.length === limit ? { cursor: null, page: nextPageNumber } : undefined;
    }
    return undefined;
  };
}

interface UseAppInfiniteQueryOptions<TData> {
  queryKey: QueryKey;
  endpoint: string;
  limit?: number;
  apiOptions?: AxiosRequestConfig;
  requireAuth?: boolean;
  /** Caching Policy: 'list' (default 30s), 'detail' (45s), 'static' (1h), 'realtime' (0s) */
  policy?: QueryPolicy;
  /** Refetch on screen re-focus (tabs/back navigation). Defaults from policy. */
  refreshOnFocus?: boolean;
  queryOptions?: Omit<
    UseInfiniteQueryOptions<
      { data: TData; meta?: PaginationMeta },
      Error,
      InfiniteData<{ data: TData; meta?: PaginationMeta }>,
      QueryKey,
      PageParamType
    >,
    'queryKey' | 'queryFn' | 'getNextPageParam' | 'initialPageParam'
  >;
}

export function useAppInfiniteQuery<TData = unknown>(opts: UseAppInfiniteQueryOptions<TData>) {
  const {
    queryKey,
    endpoint,
    limit = 10,
    apiOptions,
    queryOptions,
    requireAuth = true,
    policy = 'list',
    refreshOnFocus,
  } = opts;

  const token = useAuthStore((state) => state.userToken);
  const policyOptions = getQueryPolicyOptions(policy);

  const queryEnabled = queryOptions?.enabled;
  const isQueryEnabled = requireAuth ? queryEnabled !== false && !!token : queryEnabled !== false;

  const focusEnabled = (refreshOnFocus ?? shouldRefreshOnFocus(policy)) && isQueryEnabled;

  const query = useInfiniteQuery({
    queryKey: queryKey || [],
    initialPageParam: { page: 1, cursor: null } as PageParamType,
    staleTime: policyOptions.staleTime,
    gcTime: policyOptions.gcTime,
    refetchOnMount: policyOptions.refetchOnMount,
    refetchOnWindowFocus: policyOptions.refetchOnWindowFocus,
    refetchOnReconnect: policyOptions.refetchOnReconnect,
    ...queryOptions,
    enabled: isQueryEnabled,
    queryFn: async ({ pageParam, signal }) => {
      try {
        let page = 1;
        let cursor: string | undefined = undefined;

        if (typeof pageParam === 'number') {
          page = pageParam;
        } else if (pageParam && typeof pageParam === 'object') {
          page = pageParam.page || 1;
          cursor = pageParam.cursor || undefined;
        }

        const params: Record<string, any> = {
          limit,
          skip: (page - 1) * limit,
          page,
          ...apiOptions?.params,
        };

        if (cursor) {
          params.cursor = cursor;
        }

        const response = await apiClient.get<ApiResponse<any>>(endpoint, {
          ...apiOptions,
          signal,
          params,
        });

        if (!response.data.success) throw new Error(response.data.message);

        const resData = response.data;
        let extractedData = resData.data;
        let extractedMeta = resData.meta;

        // Handle nested PaginatedResponse: { data: { items: [...], meta: {...} } }
        if (resData.data && typeof resData.data === 'object') {
          if (Array.isArray((resData.data as any).items)) {
            extractedData = (resData.data as any).items;
            extractedMeta = (resData.data as any).meta || resData.meta;
          }
        }

        return {
          data: extractedData as TData,
          meta: extractedMeta,
        };
      } catch (error: unknown) {
        const axiosError = error as AxiosError;
        if (axiosError?.name === 'CanceledError' || axiosError?.message === 'canceled') {
          throw error;
        }
        const msg = getErrorMessage(error);
        const upgradeCheck = isUpgradeRequiredError(error);
        if (upgradeCheck.isUpgrade) {
          useUpgradePromptStore.getState().open(msg, upgradeCheck.code);
        } else {
          toast.error(msg);
        }
        throw new Error(msg);
      }
    },
    getNextPageParam: createInfiniteNextPageParam<TData>(limit),
    getPreviousPageParam: (firstPage): PageParamType | undefined => {
      if (!firstPage?.meta) return undefined;
      const meta = firstPage.meta;
      if (meta.prevCursor) {
        return {
          cursor: meta.prevCursor,
          page: Math.max(1, (meta.page ?? 1) - 1),
        };
      }
      if (meta.hasPrevPage && meta.page && meta.page > 1) {
        return {
          cursor: null,
          page: meta.page - 1,
        };
      }
      return undefined;
    },
  });

  useRefreshOnFocus({
    queryKey,
    refetch: query.refetch,
    enabled: focusEnabled,
    trimInfiniteOnRefetch: true,
    staleTime:
      typeof queryOptions?.staleTime === 'number'
        ? queryOptions.staleTime
        : policyOptions.staleTime,
  });

  return query;
}
