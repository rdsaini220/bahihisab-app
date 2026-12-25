# Architecture & Feature-Based Folder Structure (`bahihisab-app`)

All code in `bahihisab-app` follows a strict feature-based architecture aligned with `AGENTS.md`.

## 1. Root Layout
- `app/` — **Thin Expo Router routes ONLY.** Each route file must only read params, bind navigation callbacks, and render a screen from `@/features/<feature>/screens/*`. No business logic, form state, or direct API calls in `app/`.
- `src/components/` — Global, domain-agnostic UI (`ui/atoms`, `ui/molecules`, `ui/organisms`, `ui/templates`, `feedback`, `primitives`, `pos`).
- `src/core/` — Singleton config, hooks (`useTheme`, `useSafeAreaPadding`, `useAppQuery`, `useAppQClient`), stores, theme, navigation (`paths.ts`, `routes.ts`).
- `src/features/` — Self-contained business modules.
- `src/types/` — Shared global types (`common.ts`, `pos.ts`).
- `src/utils/` — Pure shared helpers (`cn.ts`, `money.ts`, `barcode.ts`, `whatsapp.ts`, `scannerClassifier.ts`).

## 2. Mandatory Feature Folder Structure
Every feature under `src/features/<feature-name>/` organizes files cleanly:
```text
src/features/<feature-name>/
├── api/          # useAppQuery / useAppMutation endpoint hooks
├── components/   # Reusable feature-scoped UI components
├── screens/      # Screen views (ONLY these imported by app/ routes)
├── schemas/      # Zod validation schemas for forms & payloads
├── types/        # Feature types & z.infer<typeof ...> schema types
├── hooks/        # Domain/business logic hooks (never duplicate global hooks!)
└── utils/        # Pure helpers, formatters, mappers
```

## 3. Code Hygiene & Limits
- **Max 500 lines per file:** Split larger screens/modules cleanly into `components/`, `hooks/`, `schemas/`, and `utils/`.
- **Zero Duplication:** Reuse global components and global hooks (`src/core/hooks/`). If the same UI block is used twice, extract a reusable component.
- **No Deep Cross-Feature Imports:** Features communicate via navigation routes, shared stores, or global components/hooks.
