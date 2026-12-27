# 🤖 AGENTS.MD — BahiHisab App Engineering, Architecture & UI Guidelines

> **Target Audience:** AI Coding Agents (Antigravity, Cursor, Copilot) & Human Engineers  
> **Repository:** `bahihisab-app` (React Native / Expo 54 / Expo Router)  
> **Design Reference (v2):** `bahihisab-monorepo/docs/row/v2/stitch_bahihisab_pos_app_ui 2/` (27 HTML screens + `screen.png` + `bahihisab_design_system.md`)  
> **Core Stack:** React 19, TypeScript (Strict), NativeWind v5 / Tailwind, TanStack React Query v5, Zustand 5, React Hook Form + Zod, FlashList

---

## 📌 Quick Summary (Mandatory Core Rules)

Whenever you create, edit, or refactor code in `bahihisab-app`, you **MUST** follow all 12 rules below:

1. **Theme-Based Classes Only (Light & Dark Mode Parity):** Never hardcode raw hex colors (`#fff`, `#000`, `bg-[#...]`, `text-black`, `bg-white`, `bg-black`) for layouts, cards, inputs, or text. Always use semantic NativeWind tokens (`bg-background`, `bg-card`, `bg-muted`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`, `bg-secondary`, `bg-highlight`, `text-highlight-foreground`, `bg-emerald-soft`, `bg-warning-soft`, `bg-error-soft`) or `useTheme()`. *(Exception: QR code quiet zone must stay `bg-white` for scanner reliability.)*
2. **Typography via `<Text size="...">` Prop Only:** Always use `@/components/ui/atoms/Text` and pass `size="..."` (`d1`, `d2`, `h1`–`h4`, `s1`, `s2`, `p1`, `b1`, `p2`, `b2`, `l1`, `c1`, `l2`, `l3`). Never override font sizes via `className="text-xs"`, `text-sm`, `text-lg`, or `text-[11px]`.
3. **Standard Tailwind Spacing Only (Zero Arbitrary Pixel Classes):** Never write `p-[20px]`, `px-[14px]`, `mt-[6px]`, `h-[52px]`, `text-[11px]`, etc. Use standard Tailwind scale tokens (`p-5`, `px-3.5`, `mt-1.5`, `min-h-12`, `gap-3`). If a design value doesn't exist in the theme scale, add it to the theme/design tokens first instead of hardcoding arbitrary bracket values.
4. **Max 500 Lines Per File:** Keep every source file strictly **≤ 500 lines**. Split large screens into cohesive subcomponents (`components/`), custom hooks (`hooks/`), schemas (`schemas/`), and helpers (`utils/`).
5. **Global Components First (No Duplication):** Reuse shared components from `src/components/` (`ScreenContainer`, `AppContainer`, `ScreenFooter`, `ScrollContainer`, `Button`, `Input`, `Text`, `Avatar`, `Header`, `OTPInput`, `AppModal`, `toast`, `EmptyState`, `LoadingState`). Build reusable components whenever a UI pattern appears in ≥ 2 places.
6. **Global `<Input />` Spacing & Consistency:** Use `@/components/ui/atoms/Input` for form text inputs so left/right padding (`px-4`), icon/slot gaps (`gap-2.5`), focus/error borders, Android vertical centering, and Light/Dark placeholders stay consistent across every screen.
7. **Safe Area & Android Bottom Navigation Guard:** Always use `useSafeAreaPadding()` (`normalScrollStyle`, `tabScrollStyle`, `footerBottomPadding`) from `@/core/hooks/useSafeAreaPadding`, `<ScreenContainer>`, and `<ScreenFooter>`. Never hardcode `pb-24`, `pb-20`, or raw bottom pixel padding, and never wrap scroll screens in `<SafeAreaView edges={['bottom']}>`. Ensure fixed CTAs and sheets never overlap Android 3-button / gesture navigation bars.
8. **Full Responsive & Tablet Support:** Layouts must work cleanly on small phones (360dp), large phones, and tablets (768dp+). Use `<AppContainer maxWidth={...}>` for centered readable forms/auth flows on tablets, flex/percentage grids instead of fixed pixel widths, and `useWindowDimensions()` when calculating dynamic sizes.
9. **Forms with React Hook Form + Zod Schemas:** Use `react-hook-form` (`useForm` / `Controller`) with `zod` schemas in `src/features/<feature>/schemas/` for forms. Derive request/form TypeScript types from the same Zod schemas (`z.infer<typeof ...>`) to keep forms, validation, and API payloads in sync.
10. **Strict Feature-Based Architecture & Clean Routing:**
    - Every feature lives under `src/features/<feature>/` using: `api/`, `components/`, `screens/`, `schemas/`, `types/`, `hooks/`, `utils/`.
    - **Expo Router files under `app/` MUST only import from `src/features/<feature>/screens/*`** (never place business logic, forms, API calls, or deep internal imports inside `app/`).
    - **Never duplicate global hooks** (`useTheme`, `useSafeAreaPadding`, `useAppQuery`, `useAppMutation`, `useAppQClient`) inside feature folders.
11. **Design Consistency with Stitch v2 Prototypes:** Mirror layout, visual hierarchy, density, and UX flows from `bahihisab-monorepo/docs/row/v2/stitch_bahihisab_pos_app_ui 2/`, mapping all colors strictly to BahiHisab semantic theme tokens (`#07382D` `secondary`, `#00AF66` `primary`, `#E6F7EF` `emerald-soft`, `#A3E635` `highlight` / `#07382D` `highlight-foreground`).
12. **Strict Type Safety, API Pattern & Performance:** Zero `any` allowed. Always use `useAppQuery` / `useAppMutation` / `useAppInfiniteQuery` with proper `policy`. Use `FlashList` for lists > 10 items, `React.memo` on rows, `useCallback` on handlers, and `cn(...)` for conditional classes.

---

## 🏛️ 1. Architecture & Directory Structure

```text
app/                            # Thin Expo Router routes ONLY (import from src/features/*/screens/)
src/
├── assets/                     # Optimized Concept C logo & app icons (single source of truth)
├── components/                 # Global, domain-agnostic UI components
│   ├── feedback/               # EmptyState, LoadingState, OfflineState, ErrorState
│   ├── pos/                    # Shared POS widgets (MoneyText, BarcodeScannerModal)
│   ├── primitives/             # modal, bottom-sheet, toast, alert-dialog
│   └── ui/
│       ├── atoms/              # Text, Button, Input, Avatar, Badge, Spinner, Divider
│       ├── molecules/          # OTPInput, SearchBar, FilterBar, MetricCard
│       ├── organisms/          # Header, MainTabs, SplashScreen
│       └── templates/          # ScreenContainer, AppContainer, ScreenFooter, ScrollContainer
├── core/                       # App foundation & singleton hooks/stores
│   ├── config/                 # brand.ts, api.ts, queryClient.ts, queryPolicies.ts
│   ├── constants/              # layout.ts (SAFE_AREA_CONFIG), posQueryKeys.ts
│   ├── hooks/                  # useTheme, useSafeAreaPadding, useAppQuery, useAppQClient
│   ├── lib/                    # axios httpClient, logger
│   ├── navigation/             # paths.ts, routes.ts, linking.ts, appShortcuts.ts
│   ├── providers/              # ThemeProvider, QueryClientProvider, BottomSheetProvider
│   ├── store/                  # auth.store, shop.store, cart.store, offlineQueue.store, ui.store
│   └── theme/                  # colors.ts, typography, radius
├── features/                   # Isolated business modules (auth, shop, home, billing, products,
│                               # inventory, waste, purchases, smart-qr, udhar, expenses,
│                               # reports, invoice-designer, team, subscriptions, settings, notifications)
├── types/                      # Global shared TypeScript definitions (common.ts, pos.ts)
└── utils/                      # Pure shared helpers (cn.ts, money.ts, barcode.ts, whatsapp.ts, scannerClassifier.ts)
```

### Mandatory Feature Module Structure
Every feature under `src/features/<feature-name>/` organizes code as:
```text
src/features/<feature-name>/
├── api/            # React Query hooks via useAppQuery / useAppMutation
├── components/     # Feature-scoped reusable UI pieces
├── screens/        # Screen components (ONLY these are imported by app/ routes)
├── schemas/        # Zod schemas for forms & API payloads
├── types/          # Feature types + z.infer<typeof schema> types
├── hooks/          # Feature-specific state/logic hooks (reuse global hooks first!)
└── utils/          # Pure helpers, formatters, mappers
```

> **Route Import Rule:** `app/**` files must stay thin wrappers that read route params (`useLocalSearchParams`), handle `router.*` callbacks, and render a screen from `@/features/<feature>/screens/<ScreenName>`.

---

## 🎨 2. Theme, Dark Mode & Design Tokens (Mandatory)

| Purpose | Semantic Class (NativeWind) | Light | Dark |
| :--- | :--- | :--- | :--- |
| **Screen Background** | `bg-background` | `#FFFFFF` | `#121214` |
| **Card / Surface** | `bg-card` | `#FFFFFF` | `#1C1C1E` |
| **Input / Muted Pill** | `bg-muted` / `bg-input` | `#F4F4F5` | `#27272A` |
| **Primary Text** | `text-foreground` | `#09090B` | `#FFFFFF` |
| **Muted / Subtext** | `text-muted-foreground` | `#71717A` | `#9CA3AF` |
| **Borders / Dividers** | `border-border` | `#E4E4E7` | `#3A3A3F` |
| **Brand Primary** | `bg-primary`, `text-primary` | `#00AF66` | `#00AF66` |
| **Brand Secondary (Hero/CTA)** | `bg-secondary` | `#07382D` | `#07382D` |
| **Highlight Action (FAB/CTA)** | `bg-highlight`, `text-highlight-foreground` | `#A3E635` / `#07382D` | `#A3E635` / `#07382D` |
| **Soft Tints** | `bg-emerald-soft`, `bg-warning-soft`, `bg-error-soft` | Soft tint | Subtle dark-safe tint |

- Always pass `placeholderTextColor={isDark ? colors.dark.mutedForeground : colors.mutedForeground}` on raw `TextInput`s (or prefer global `<Input />` which handles this automatically).
- Keep `bg-muted` distinct from `bg-card` in dark mode for clear contrast.
- Always pass `color={...}` from `useTheme()` to `<Ionicons>` and SVGs.
- Wrap conditional class lists in `cn(...)` from `@/utils/cn`.

---

## 📏 3. Safe Area, Responsive Layout & Tablet Support

- **Root:** Wrap every screen in `<ScreenContainer>` (`includeSafeArea={true}` only when there is no `<Header>`).
- **Horizontal Padding & Tablet Centering:** Wrap content in `<AppContainer>` (uses `SAFE_AREA_CONFIG.SCREEN_PADDING_HORIZONTAL`). For auth, forms, and single-column detail screens, pass `maxWidth={480}` or `maxWidth={640}` so tablets center content cleanly instead of stretching edge-to-edge.
- **Fixed Bottom Actions:** Always wrap fixed CTAs inside `<ScreenFooter>` (`useBottomSafePadding()` protects against Android gesture/3-button navigation overlap!).
- **Scrollable Lists:** Always pass `contentContainerStyle={tabScrollStyle}` (on bottom-tab screens) or `contentContainerStyle={normalScrollStyle}` (on sub-screens).
- **Forbidden:** Never hardcode `pb-24`, `pb-20`, `paddingBottom: 96`, or wrap scrollable lists in `<SafeAreaView edges={['bottom']}>`.

---

## 📝 4. Forms, Schemas & API Types

- Define every form schema with **Zod** in `src/features/<feature>/schemas/`.
- Use **`react-hook-form`** (`useForm`, `Controller`) for form state, validation, touched/dirty states, and submission errors.
- Derive form and request types via `z.infer<typeof schema>` inside `src/features/<feature>/types/` — avoid duplicating interfaces between forms and API calls.
- All HTTP calls go through `useAppQuery` / `useAppMutation` / `useAppInfiniteQuery` from `@/core/hooks/useAppQuery` with explicit `policy` (`'list' | 'detail' | 'static' | 'realtime'`).

---

## 🧩 5. Global Components, Feedback & Performance

- Use `<Button>`, `<Input>`, `<Text size="...">`, `<Header>`, `<OTPInput>`, `<AppModal>`, `toast`, `<EmptyState>`, `<LoadingState>`.
- `OfflineState` is **ONLY** allowed on the Home dashboard; sub-screens use `<EmptyState type="error" actionLabel="Retry" onAction={refetch} />`.
- Prefer `Pressable` with `active:opacity-75` / `active:scale-[0.98]`; guard Android rounded dynamic backgrounds with `overflow: 'hidden'`.
- Lists > 10 items: use `FlashList` with `keyExtractor`, `extraData={isDark}`, `React.memo` on rows, and `useCallback` on callbacks.
- No `any`, no unused imports, no `console.log`, and keep every file **≤ 500 lines**.

---

## 🔒 6. Git Safety Rule

- **Never** auto-stage (`git add`) or auto-commit (`git commit`) without explicit user request. Always leave changes unstaged for user review.

---

## 🌐 7. Mandatory 3-Language i18n Rule (Hinglish, English, Hindi)

- **NO hardcoded user-facing text** in new or updated screens, modals, loaders, badges, empty/error states, permission messages, or toasts.
- Every new visible string MUST use `useTranslation()` (`t('namespace.key')`) or `i18n.t('namespace.key')` (for non-component helpers).
- Always add **every** new key to **ALL 3 locale files with exact 100% key parity** in the same change:
  1. `src/core/i18n/locales/hi-Latn.json` *(default — natural everyday Hinglish: "Lena Hai", "Dena Hai", "Kaccha Bill", "Sirf Billing")*
  2. `src/core/i18n/locales/en.json` *(clear simple English)*
  3. `src/core/i18n/locales/hi.json` *(easy everyday spoken Hindi Devanagari — avoid stiff/rare Sanskritized words)*
- Verify key parity across all 3 JSON files before finishing any feature task.
