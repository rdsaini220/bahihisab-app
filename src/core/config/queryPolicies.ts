/**
 * Large-Scale Production Query Policies.
 *
 * LIST     → 5-minute soft cache; refetch on screen focus once stale.
 * DETAIL   → 5-minute soft cache; refetch on screen focus once stale.
 * STATIC   → Long cache (1h); no focus refetch (categories and static configs).
 * REALTIME → Zero soft cache (0s); immediate refetch on mount and focus (live feeds, debt balances).
 */

export type QueryPolicy = 'list' | 'detail' | 'static' | 'realtime';

export interface QueryPolicyOptions {
  staleTime: number;
  gcTime: number;
  refetchOnMount: boolean | 'always';
  refetchOnWindowFocus: boolean;
  refetchOnReconnect: boolean;
}

const POLICIES: Record<
  QueryPolicy,
  QueryPolicyOptions & { refreshOnFocus: boolean }
> = {
  list: {
    staleTime: 1000 * 60 * 5, // 5 minutes soft cache
    gcTime: 1000 * 60 * 20,
    refetchOnMount: true,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    refreshOnFocus: true,
  },
  detail: {
    staleTime: 1000 * 60 * 5, // 5 minutes soft cache
    gcTime: 1000 * 60 * 20,
    refetchOnMount: true,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    refreshOnFocus: true,
  },
  static: {
    staleTime: 1000 * 60 * 60,
    gcTime: 1000 * 60 * 60 * 24,
    refetchOnMount: true,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    refreshOnFocus: false,
  },
  realtime: {
    staleTime: 0,
    gcTime: 1000 * 60 * 5,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    refreshOnFocus: true,
  },
};

export const QUERY_POLICIES = POLICIES;

/**
 * Returns query options (staleTime, gcTime, refetchOnMount, etc.) for a policy.
 */
export function getQueryPolicyOptions(
  policy: QueryPolicy = 'list'
): QueryPolicyOptions {
  const { refreshOnFocus: _r, ...rest } = POLICIES[policy];
  return rest;
}

/**
 * Checks if screen focus refetching should be enabled for a given policy.
 */
export function shouldRefreshOnFocus(policy: QueryPolicy = 'list'): boolean {
  return POLICIES[policy].refreshOnFocus;
}
