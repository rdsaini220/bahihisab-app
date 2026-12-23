# Performance & List Optimization Guidelines

React Native applications demand strict performance practices to guarantee 60fps scrolling and eliminate memory leaks.

## 1. List Recycling with FlashList
- For any collection with more than 10 items (transactions, contacts, activity items), use `FlashList` instead of standard React Native `ScrollView` or `FlatList`.
- Always specify `estimatedItemSize` (approximate pixel height of an item).
- Provide stable `keyExtractor`:
  ```typescript
  keyExtractor={(item) => String(item.id)}
  ```
- Use `SafeFlashListProps` pattern for React 19 compatibility:
  ```typescript
  import { FlashList, FlashListProps } from '@shopify/flash-list';

  type SafeFlashListProps<T> = FlashListProps<T>;
  export const SafeFlashList = FlashList as unknown as React.ComponentType<SafeFlashListProps<ItemType>>;
  ```

## 2. Memoization Best Practices
- **`useCallback`**: Every event handler passed into list items (`renderItem`, `onPress`, `onEndReached`, `onRefresh`) must be wrapped in `useCallback`.
- **`React.memo`**: Complex item views (`TransactionCard`, `FriendItem`, `GroupCard`) must be wrapped in `React.memo` to prevent re-renders when parent states change.
- **`useMemo`**: Filter operations and heavy math calculations must be wrapped in `useMemo`.

## 3. Financial Transaction Invariants
- **Settlement Transactions**: Strictly 1-to-1 (one payer pays one receiver). Never split settlements equally across multiple group members.
- **Category Matcher**: If description input does not match any category, leave category empty (`null`). Do not force an arbitrary fallback.
