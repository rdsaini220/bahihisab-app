# Strict Type Safety, Schemas & Form Validation (`bahihisab-app`)

## 1. Zero `any` Policy
- Never use `any` in props, state, function arguments, or returns. Use `unknown` with narrowing when shape is dynamic.

## 2. Shared Zod Schemas & API Types
- Define form & payload schemas with **Zod** inside `src/features/<feature>/schemas/`.
- Derive TypeScript types using `z.infer<typeof schema>` inside `src/features/<feature>/types/` so form validation and API request/response types never drift apart.

## 3. Navigation & Lists
- Always use typed routes from `@/core/navigation/routes`.
- Use the `SafeFlashListProps<T>` wrapper pattern for React 19 + FlashList compatibility.
