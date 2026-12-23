# API, Data Fetching & Hooks Guidelines

All API communication must use TanStack React Query through the application wrappers in `@/core/hooks/useAppQuery`.

## 1. Data Fetching (GET Requests)
Use `useAppQuery` for standard queries:
```typescript
import { useAppQuery } from '@/core/hooks/useAppQuery';

export const useGroupDetails = (groupId: string) => {
  return useAppQuery<GroupDetails>({
    queryKey: ['group', groupId],
    endpoint: `/groups/${groupId}`,
    policy: 'detail', // 'list' (30s) | 'detail' (45s) | 'static' (1h) | 'realtime' (0s)
    refreshOnFocus: true,
  });
};
```

## 2. Paginated / Infinite Lists
Use `useAppInfiniteQuery` for paginated feeds:
```typescript
import { useAppInfiniteQuery } from '@/core/hooks/useAppQuery';

export const useActivityFeed = () => {
  return useAppInfiniteQuery<ActivityItem>({
    queryKey: ['activity-feed'],
    endpoint: '/activities',
    policy: 'list',
  });
};
```

## 3. Mutations (POST / PUT / PATCH / DELETE)
Use `useAppMutation` for state-changing operations:
```typescript
import { useAppMutation } from '@/core/hooks/useAppQuery';

export const useUpdateGroup = (groupId: string) => {
  return useAppMutation<GroupResponse, UpdateGroupPayload>({
    endpoint: `/groups/${groupId}`,
    method: 'PUT',
    invalidateQueryKeys: [['group', groupId], ['groups']],
    showSuccessToast: true,
    successMessage: 'Group updated successfully',
  });
};
```

## 4. Query Policies Summary
- `'list'`: `staleTime: 30s`, `gcTime: 5m`, refetches on focus. Best for feeds, friends, and group lists.
- `'detail'`: `staleTime: 45s`, `gcTime: 10m`. Best for single item detail views.
- `'static'`: `staleTime: 1h`, `gcTime: 24h`. Best for categories, configuration, and app metadata.
- `'realtime'`: `staleTime: 0s`. Always refetches.

## 5. Centralized Cache Management
Use `useAppQClient` for safe cache interactions without manipulating raw cache keys:
```typescript
import { useAppQClient } from '@/core/hooks/useAppQClient';

const { invalidateQueries, getQueryData, setQueryData } = useAppQClient();
```
