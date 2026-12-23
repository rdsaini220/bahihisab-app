# 🤖 AGENTS.MD — BahiPen App Engineering, Architecture & UI Guidelines

> **Target Audience:** AI Coding Agents (Antigravity, Cursor, Copilot) & Human Engineers  
> **Repository:** `bahipen-app` (React Native / Expo 54 / Expo Router)  
> **Core Stack:** React 19, TypeScript (Strict), NativeWind v5 / Tailwind, TanStack React Query v5, Zustand, FlashList

---

## 📌 Quick Summary for AI Agents
Whenever you write, refactor, or generate code in `bahipen-app`, you **MUST** adhere to these 8 core pillars:
1. **Theme & Dark Mode First:** Never hardcode raw hex colors (`#fff`, `#000`, `bg-white`, `bg-black`) for screens/cards. Always use NativeWind semantic classes (`bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`) or `useTheme()`.
2. **Global Layout & Safe Area System (Zero Hardcoded Bottom Spacing):** Single source of truth is `useSafeAreaPadding()` from `@/core/hooks/useSafeAreaPadding`. Never hardcode `pb-24`, `pb-20`, or raw pixel values for bottom padding. Scrollable lists must pass `contentContainerStyle={normalScrollStyle}` (or `tabScrollStyle` on tab screens). Never wrap entire scroll screens in outer `<SafeAreaView edges={['bottom']}>`.
3. **Screen Templates & Page Structure:** Every screen root must be wrapped in `<ScreenContainer>`. Content with horizontal padding must use `<AppContainer>`. Fixed bottom CTA / Save action bars must use `<ScreenFooter>`.
4. **Reuse Global Components & Touchables:** Never reinvent buttons, inputs, modals, or state views. Use `src/components/ui/atoms`, `src/components/feedback`, and `src/components/primitives`. For interactive touchables, prefer `Pressable` with NativeWind active feedback (`active:opacity-70`, `active:scale-[0.98]`), and always ensure `overflow: 'hidden'` with `borderRadius` on dynamic backgrounds.
5. **Strict Type Safety (No `any`):** No `any` types allowed. Use proper generics, `ApiResponse<T>`, `SafeFlashListProps<T>`, and typed navigation routes from `@/core/navigation/routes`.
6. **Standard API Data Fetching:** Always use `useAppQuery`, `useAppInfiniteQuery`, and `useAppMutation` from `@/core/hooks/useAppQuery` with proper `policy` ('list' | 'detail' | 'static' | 'realtime'). Never make raw `fetch` calls. Centralize cache reads/invalidations via `useAppQClient`.
7. **UI Feedback State Rules:** `OfflineState` is **ONLY** allowed on `HomeScreen`. Sub-screens must use `EmptyState` with `type="error"` and `onAction={refetch}`. Use `EmptyState` when list is empty, and skeletons on initial loading (`isLoading && !isRefetching`).
8. **Performance, Recycling & Memoization:** Use `FlashList` for lists with >10 items. Wrap all list item components in `React.memo` and callbacks in `useCallback`. Settlement transactions are strictly 1-to-1.

---

## 🏛️ 1. Architecture & Directory Structure

The project follows a modular, feature-oriented structure inside `src/`. Reusable logic and UI elements are layered according to atomic design principles.

```
src/
├── components/                 # Global, domain-agnostic UI components
│   ├── feedback/               # UI status views (EmptyState, ErrorState, LoadingState, OfflineState)
│   ├── forms/                  # Form controls (OtpInput, Select, Form fields)
│   ├── primitives/             # Low-level primitives (modal, bottom-sheet, toast, alert-dialog)
│   └── ui/                     # Design tokens & templates
│       ├── atoms/              # Text, Button, Input, Icon, Avatar, Badge, Spinner, Divider
│       ├── molecules/          # SearchBar, FilterBar, MetricCard, UserTile
│       ├── organisms/          # Header, DatePickerModal, MainTabs
│       └── templates/          # ScreenContainer, AppContainer, ScreenFooter, ScrollContainer, KeyboardContainer
├── core/                       # App foundation, infrastructure & shared singleton logic
│   ├── config/                 # React Query client & policies (queryPolicies.ts)
│   ├── constants/              # Global constants, layout metrics (SAFE_AREA_CONFIG), query keys
│   ├── hooks/                  # Global hooks (useTheme, useSafeAreaPadding, useAppQuery, useAppQClient, useBottomSafePadding)
│   ├── lib/                    # HTTP client (axios instance), logger
│   ├── navigation/             # Type-safe routes and paths (routes.ts, paths.ts)
│   ├── providers/              # ThemeProvider, BottomSheetProvider, QueryClientProvider
│   ├── store/                  # Global Zustand stores (auth.store, ocr.store, ui.store)
│   └── theme/                  # Design tokens, colors (finance colors, gray scale), radius
├── features/                   # Business feature modules (isolated & self-contained)
│   ├── activity/               # Notifications & activity feed
│   ├── add-transaction/        # Manual create/edit transaction, split bills, settlements
│   ├── auth/                   # Login, OTP, Register, Passwords
│   ├── category/               # Category selector modal & intelligent keyword matcher
│   ├── friends/                # Friends ledger & management
│   ├── group-details/          # Group balance overview, members, settle-up, manage hub
│   ├── groups/                 # Group list & shared split spaces
│   ├── home/                   # Dashboard, balance cards, recent transactions
│   ├── ocr/                    # Smart receipt scanner & parser
│   ├── reports/                # Financial analytics & category breakdown charts
│   └── selection/              # Context selector (Friend vs Group)
└── types/                      # Global TypeScript definitions (common.ts, transactions.ts, etc.)
```

### Modular Feature Layout
Each feature under `src/features/<feature>/` must strictly organize its files as:
```
src/features/<feature-name>/
├── components/      # UI components specific only to this feature
├── screens/         # Screen views rendered by expo-router
├── hooks/           # Custom React hooks for business logic and queries
├── types/           # Feature-specific TypeScript interfaces/types
└── utils/           # Helper functions, formatters, and math calculations
```

---

## 🎨 2. Theme & Dark Mode Conventions (Mandatory)

The app supports dynamic **Light & Dark modes** configured via NativeWind CSS variables and the React Native theme context.

### A. Semantic NativeWind Classes (Use in JSX)
Never hardcode raw colors like `bg-white`, `bg-[#141414]`, or `text-black`. Always use semantic classes that automatically switch between light and dark themes:

| Purpose | Semantic Class (NativeWind) | Light Mode Value | Dark Mode Value |
| :--- | :--- | :--- | :--- |
| **Screen Background** | `bg-background` | `#FFFFFF` | `#121214` (`dark[1]`) |
| **Cards & List Rows** | `bg-card` | `#FFFFFF` | `#1C1C1E` (`dark[2]`) |
| **Inputs / Muted Pill / Section Header** | `bg-muted` / `bg-input` | `#F4F4F5` | `#27272A` (`dark[4]`) |
| **Primary Text** | `text-foreground` | `#09090B` | `#FFFFFF` |
| **Subtext / Muted** | `text-muted-foreground` | `#71717A` | `#9CA3AF` |
| **Borders & Dividers** | `border-border` | `#E4E4E7` | `#3A3A3F` (`dark[5]`) |
| **Brand Primary** | `bg-primary`, `text-primary` | `#00AF66` | `#00AF66` |
| **Error / Destructive**| `bg-error`, `text-error` | `#F75555` | `#F75555` |

> **Dark Mode Parity Rules (CRITICAL):**
> 1. **Never set `bg-muted === bg-card` in dark mode.** `bg-muted` (`#27272A`) must stay visually distinct from `bg-card` (`#1C1C1E`) so search pills, section headers (`SettingsSectionHeader`), `Default` badges, header icon buttons, and active tabs match Light Mode contrast 1:1.
> 2. **Visible Hairline Dividers:** Avoid overly faint dividers like `border-border/35` in dark mode — use `border-border/50` or `border-border/55` in NativeWind, or `isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.07)'` in `StyleSheet` rows.
> 3. **Modals & Bottom Sheets:** Always use explicit RGBA backdrop dimming via `style` (`isDark ? 'rgba(0,0,0,0.78)' : 'rgba(0,0,0,0.55)'`), add a subtle border on dark modal cards (`isDark && 'border border-border/70'`), and use theme-aware close icon colors (never dim `colors.gray[600]` on dark `bg-muted`).
> 4. **Lists & RefreshControl:** Pass `extraData={isDark}` to `FlashList` when rows depend on theme, and set `<RefreshControl colors={[colors.primary]} tintColor={isDark ? colors.white : colors.primary} />`.
> 5. **Inputs & Placeholders:** Pass semantic `placeholderTextColor` (`isDark ? colors.dark.mutedForeground : colors.mutedForeground`) when overriding input chrome.
> 6. **No Hardcoded Palette Classes:** Never use `border-red-500`, `bg-emerald-500`, `text-purple-500`, `bg-white`, or `bg-black` — use semantic tokens (`border-error`, `bg-income-soft`, `text-group`, `bg-card`, `text-foreground`).

### B. JavaScript / Native Props Styling (`useTheme`)
When passing color props to native elements, icons, vector libraries, or inline SVG props, always use the `useTheme` hook:
```typescript
import { useTheme } from '@/core/hooks/useTheme';

export const MyComponent = () => {
  const { colors, isDark } = useTheme();

  return (
    <Ionicons 
      name="wallet-outline" 
      size={20} 
      color={isDark ? colors.white : colors.gray[800]} 
    />
  );
};
```

### C. Financial Accent Colors
Financial categories and transaction indicators must use standardized tokens from `colors.finance` (defined in `@/core/theme/colors`):
* `colors.finance.expense` / `colors.finance.expenseSoft` (`#F75555`)
* `colors.finance.income` / `colors.finance.incomeSoft` (`#00AF66`)
* `colors.finance.investment` / `colors.finance.investmentSoft` (`#1A96F0`)
* `colors.finance.loan` / `colors.finance.loanSoft` (`#FF981F`)
* `colors.finance.settlement` / `colors.finance.settlementSoft` (`#00BCD4`)

### D. Class Name Merging
Always wrap combined or conditional class strings with `cn(...)` from `@/utils/cn`:
```tsx
import { cn } from '@/utils/cn';

<View className={cn(
  "p-4 rounded-2xl bg-card border border-border/50",
  isSelected && "border-primary bg-primary/10"
)} />
```

### E. Standard Tailwind Spacing & Typography Rules (No Arbitrary Pixel Classes)
1. **No arbitrary pixel spacing/sizing classes:** Avoid `p-[20px]`, `px-[14px]`, `mt-[6px]`, `text-[11px]`, etc. Use existing Tailwind scale classes instead (e.g., `p-5`, `px-3.5`, `mt-1.5`, `gap-x-3`, `rounded-full`).
   * *Exception:* Only use an arbitrary value when aligning to an exact geometric offset that has no Tailwind token (e.g. inset avatar divider calculated from `px-4 + w-12 + mr-3.5`).
2. **Always use `<Text size="...">` semantic tokens** instead of overriding font size with `className="text-xs"` or `text-[10px]`:
   * Valid `TextSize` keys (from `@/components/ui/atoms/Text`): `d1`, `d2`, `h1`, `h2`, `h3`, `h4`, `s1`, `s2`, `p1`, `b1`, `p2`, `b2`, `l1`, `c1`, `l2`, `l3`.
   * If a needed size is missing, add it to `SIZE_STYLES` in `Text/index.tsx` first rather than writing ad-hoc font-size classes.
3. **File Size & Hygiene:** Keep files strictly `< 500` lines, split cleanly by feature folders (`components/`, `screens/`, `hooks/`, `types/`, `utils/`), and avoid unused imports/vars or `console.log`.

---

## 📐 3. Screen Templates & Global Layout System

To prevent UI fragmentation, inconsistent margins, and broken safe area insets, **ALL screens must be built using the official template components from `src/components/ui/templates/`:**

### A. ScreenContainer (`@/components/ui/templates/ScreenContainer`)
The root container for every page in `bahipen-app`.
* Automatically applies `bg-background` and handles the theme-aware `<StatusBar>`.
* Use `includeSafeArea={true}` **only** when a screen does **not** have a `<Header>` (e.g. auth screens). When a `<Header>` is present, leave it `false` since the Header handles top insets.
* **STRICT RULE:** Never wrap a screen or scroll list with `<SafeAreaView edges={['bottom']}>`. It creates double bottom insets and cuts off scroll content.

```tsx
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { Header } from '@/components/ui/organisms/Header';

export const MyScreen = () => (
  <ScreenContainer>
    <Header title="My Screen" showBackButton />
    {/* Page content */}
  </ScreenContainer>
);
```

### B. AppContainer (`@/components/ui/templates/AppContainer`)
The universal horizontal layout container.
* Applies consistent horizontal padding across the entire app via `SAFE_AREA_CONFIG.SCREEN_PADDING_HORIZONTAL` (16px).
* Use inside screens to wrap content sections, card lists, search bars, and forms:
```tsx
import { AppContainer } from '@/components/ui/templates/AppContainer';

<AppContainer className="pt-2">
  <SearchBar value={search} onChangeText={setSearch} />
</AppContainer>
```

### C. ScreenFooter (`@/components/ui/templates/ScreenFooter`)
The unified fixed bottom action bar for primary CTA / Save / Submit buttons.
* Automatically computes safe area bottom padding via `useBottomSafePadding()`, ensuring buttons float comfortably above the home indicator / navigation pill across all iPhones and Androids.
* Provides top border `withBorder={true}` (default) and background variants: `variant="background" | "card" | "transparent"`.
* **STRICT RULE:** Never build custom absolute-bottom button containers with manual `bottom: 0` or hardcoded `pb-6`. Always use `<ScreenFooter>`:

```tsx
import { ScreenFooter } from '@/components/ui/templates/ScreenFooter';
import { Button } from '@/components/ui/atoms/Button';

<ScreenFooter variant="card">
  <Button label="Save Changes" onPress={handleSave} loading={isPending} />
</ScreenFooter>
```

### D. ScrollContainer (`@/components/ui/templates/ScrollContainer`)
Pre-configured `ScrollView` for non-list scrollable pages (forms, profiles, settings).
* Automatically calculates scroll clearance using `useSafeAreaPadding()`.
* Pass `hasTabNavigation={true}` on tab screens (applies `tabScrollPadding`), and `false` on sub-screens (applies `normalScrollPadding`).

---

## 📏 4. Safe Area Metrics & Scroll Padding (`useSafeAreaPadding`)

All bottom padding, scroll clearance, and header spacing are centrally controlled by `SAFE_AREA_CONFIG` in `@/core/constants/layout` and the `useSafeAreaPadding` hook.

### A. Central Hook: `useSafeAreaPadding()`
```typescript
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';

const {
  headerTopPadding,       // Top inset + 1px header spacing
  tabBarHeight,           // Floating tab bar height
  tabScrollPadding,       // Clearance for screens WITH bottom tabs (tabBar + inset + 16px)
  normalScrollPadding,    // Clearance for sub-screens WITHOUT tabs (inset + 16px)
  footerBottomPadding,    // Bottom padding for fixed ScreenFooter
  normalScrollStyle,      // Pre-built style object: { paddingBottom: normalScrollPadding }
  tabScrollStyle,         // Pre-built style object: { paddingBottom: tabScrollPadding }
} = useSafeAreaPadding();
```

### B. Standard List Content Padding Rule (FlashList / FlatList)
Every scrollable list in the app **must** use the centralized style objects for `contentContainerStyle`:
* **Sub-Screens (no bottom tab bar):**
  ```tsx
  const { normalScrollStyle } = useSafeAreaPadding();

  <SafeFlashList
    data={items}
    renderItem={renderItem}
    contentContainerStyle={normalScrollStyle}
  />
  ```
* **Tab Screens (screens with bottom tabs):**
  ```tsx
  const { tabScrollStyle } = useSafeAreaPadding();

  <SafeFlashList
    data={items}
    renderItem={renderItem}
    contentContainerStyle={tabScrollStyle}
  />
  ```

### C. 🚫 Forbidden Layout Anti-Patterns
1. ❌ **NEVER hardcode bottom spacing:** Do not write `className="pb-24"`, `className="pb-20"`, `style={{ paddingBottom: 96 }}` in list containers or tab content.
2. ❌ **NEVER stack duplicate bottom padding:** Do not put `pb-24` on a screen container AND another `pb-24` inside child tab items.
3. ❌ **NEVER put `<SafeAreaView edges={['bottom']}>` outside scroll views:** This creates double insets (68px+ dead space) and stops scroll lists from rendering behind the device home bar.

---

## 🧩 5. Global Components & Design System

Always prioritize importing existing components from `src/components/` over creating custom implementations:

### Atoms (`src/components/ui/atoms`)
* **`Button`**: Primary, secondary, outline, ghost, and danger variants with built-in loading spinner:
  ```tsx
  import { Button } from '@/components/ui/atoms/Button';
  <Button label="Save" onPress={handleSave} loading={isPending} />
  ```
* **`Input`**: Form input with label, error states, and icon slots.
* **`Text`**: Standardized typography tokens (`d1`, `d2`, `h1`–`h4`, `s1`, `s2`, `p1`, `b1`, `p2`, `b2`, `l1`, `c1`, `l2`, `l3`). Never bypass with raw `text-[10px]` / `text-xs` classes.
* **`Avatar`**: User & group avatars with auto fallback initials and online/offline badges.

### Touchables & Interactive Elements (`Pressable` vs `TouchableOpacity`)
* **Prefer `Pressable` for new components:** Meta / React Native officially recommends `Pressable` over `TouchableOpacity`.
* **Visual Feedback is Mandatory:** When using `Pressable`, always pair with NativeWind active feedback:
  ```tsx
  <Pressable 
    onPress={handlePress}
    hitSlop={8}
    className="active:opacity-70 active:scale-[0.98]"
  >
    <Text>Action</Text>
  </Pressable>
  ```
* **Android Dynamic Background Bug Guard:** When applying dynamic `backgroundColor` on active states, **ALWAYS** specify `borderRadius` and `overflow: 'hidden'` both in styles and inline to prevent Android's native drawable layer from rendering sharp rectangle corners:
  ```tsx
  <View
    style={[
      styles.iconContainer,
      {
        backgroundColor: isFocused ? 'rgba(0, 175, 102, 0.14)' : 'transparent',
        borderRadius: 16,
        overflow: 'hidden',
      },
    ]}
  >
    <Ionicons name={icon} size={22} color={color} />
  </View>
  ```

### Primitives & Feedback
* **`toast`**: Never use `Alert.alert` for transient messages; use `@/components/primitives/toast`:
  ```typescript
  import { toast } from '@/components/primitives/toast';
  toast.success('Transaction created successfully');
  toast.error('Failed to sync changes');
  ```
* **`AppModal`**: Standard bottom-sheet or center modal with backdrop dismiss and header controls.
* **`useAppDialog`**: Centralized confirmation dialogs (`confirm({ title, message, onConfirm })`).
* **`EmptyState`**: Use for 0 items or sub-screen error retry states:
  ```tsx
  import { EmptyState } from '@/components/feedback/EmptyState';

  // Empty list
  <EmptyState title="No transactions yet" description="Add your first expense" />

  // Sub-screen query failure (with retry)
  <EmptyState 
    type="error" 
    title="Failed to load data" 
    description={error?.message || "Please check your connection."} 
    actionLabel="Try Again" 
    onAction={refetch} 
  />
  ```
* **`OfflineState`**: **STRICT RULE:** Only used on `HomeScreen`. Sub-screens must never block full UI with `OfflineState`.
* **`GlobalErrorScreen`**: Rendered automatically by `AppErrorBoundary` for uncaught runtime crashes.

---

## 🌐 6. API Calls, Data Fetching & Caching (`useAppQuery`)

All network requests must go through the centralized wrappers in `@/core/hooks/useAppQuery` which handle auth tokens, caching policies, focus refetching, and error toasts:

### A. Queries (GET)
```typescript
import { useAppQuery } from '@/core/hooks/useAppQuery';
import { Transaction } from '@/types/transactions';

export const useTransactions = (groupId?: string) => {
  return useAppQuery<Transaction[]>({
    queryKey: ['transactions', groupId],
    endpoint: `/groups/${groupId}/transactions`,
    policy: 'list', // 'list' (30s) | 'detail' (45s) | 'static' (1h) | 'realtime' (0s)
    refreshOnFocus: true,
  });
};
```

### B. Mutations (POST / PUT / PATCH / DELETE)
```typescript
import { useAppMutation } from '@/core/hooks/useAppQuery';

export const useCreateTransaction = () => {
  return useAppMutation<TransactionResponse, CreateTransactionPayload>({
    endpoint: '/transactions',
    method: 'POST',
    invalidateQueryKeys: [['transactions'], ['groups']],
    showSuccessToast: true,
    successMessage: 'Transaction added successfully',
  });
};
```

### C. Cache Management (`useAppQClient`)
Use `useAppQClient` for centralized cache reads and invalidations across features:
```typescript
import { useAppQClient } from '@/core/hooks/useAppQClient';

const { invalidateQueries, getQueryData, setQueryData } = useAppQClient();
```

---

## 🛡️ 7. TypeScript & Strict Type Safety

* **No `any` Allowed:** Never use `any`. Always declare proper interfaces or use `unknown` with runtime type narrowing.
* **FlashList & React 19 Compatibility:** When using `@shopify/flash-list`, use the `SafeFlashListProps` pattern:
  ```typescript
  import { FlashList, FlashListProps } from '@shopify/flash-list';

  type SafeFlashListProps<T> = FlashListProps<T>;
  export const SafeFlashList = FlashList as unknown as React.ComponentType<SafeFlashListProps<ItemType>>;
  ```
* **Navigation Links:** Use type-safe route helpers from `@/core/navigation/routes`:
  ```typescript
  import { routes } from '@/core/navigation/routes';
  router.push(routes.group.detail(groupId));
  router.push(routes.transaction.add());
  ```

---

## ⚡ 8. Performance & UX Conventions

1. **Lists & Recycling:** Use `FlashList` (v2) for lists with >10 items. Always specify `keyExtractor`, `getItemType` (for mixed rows), and `extraData={isDark}` (when row styling depends on theme). Avoid per-row `useTheme()` / `ReanimatedSwipeable` in high-frequency feeds.
2. **Callback Memoization:** Wrap all callbacks passed to list render items (`renderItem`, `onPress`, `onEndReached`) in `useCallback` to avoid unnecessary child re-renders.
3. **Card Memoization:** Wrap complex list items (e.g. `TransactionCard`, `FriendItem`, `GroupCard`) in `React.memo`.
4. **Settlement Invariant:** Settlement transactions are strictly 1-to-1 (one payer, one receiver). Never split settlements across multiple users.
5. **Class Merging:** Always use `cn(...)` from `@/utils/cn` when combining NativeWind class strings.
