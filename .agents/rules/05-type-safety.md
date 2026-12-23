# Strict Type Safety Guidelines

This codebase operates under strict TypeScript rules. 

## 1. Zero `any` Policy
- Never use `any` in props, state, function arguments, or returns.
- If data shape is unknown upfront, type it as `unknown` and use type narrowing / type guards.
- API models must extend standard schemas or be strongly typed interfaces.

## 2. FlashList & Third-Party Typing Fixes
When third-party components (such as `@shopify/flash-list`) produce type incompatibilities with React 19 typings:
- Wrap them safely using an extended interface rather than casting to `any`:
```typescript
interface SafeFlashListProps<T> extends FlashListProps<T> {
  estimatedItemSize: number;
}
export const SafeFlashList = FlashList as unknown as React.ComponentType<SafeFlashListProps<T>>;
```

## 3. Navigation Route Types
Always use strongly typed route helpers from `@/core/navigation/routes`:
```typescript
import { routes } from '@/core/navigation/routes';
import { router } from 'expo-router';

// Navigate to group detail
router.push(routes.group.detail(groupId));

// Navigate to transaction edit
router.push(routes.transaction.edit(transactionId));
```
