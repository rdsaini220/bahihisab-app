# Global Components, Templates & UI Feedback Rules

To maintain high visual quality and UI consistency across iOS and Android, reuse global components and follow strict template and feedback state rules.

## 1. Screen Templates Directory (`src/components/ui/templates/`)

All screens must be structured using the official template components:

- **`ScreenContainer`** (`@/components/ui/templates/ScreenContainer`): Root wrapper for every screen. Applies `bg-background` and theme-aware `<StatusBar>`. Never wrap scroll views in outer `<SafeAreaView edges={['bottom']}>`.
- **`AppContainer`** (`@/components/ui/templates/AppContainer`): Applies universal horizontal padding (`px-4` / `16px`) via `SAFE_AREA_CONFIG.SCREEN_PADDING_HORIZONTAL`.
- **`ScreenFooter`** (`@/components/ui/templates/ScreenFooter`): Fixed bottom action bar for primary CTA / Save buttons. Automatically handles safe area bottom padding (`useBottomSafePadding()`), top border `withBorder={true}`, and variants (`variant="background" | "card"`). Never build custom absolute bottom containers with manual padding.
- **`ScrollContainer`** (`@/components/ui/templates/ScrollContainer`): Pre-configured scroll view applying `useSafeAreaPadding()` based on `hasTabNavigation`.

## 2. Atoms & Primitives Directory (`src/components/ui/atoms/`, `src/components/primitives/`)

Import components from `src/components/` rather than rolling custom UI:
- **`Button`** (`@/components/ui/atoms/Button`): Supports `variant="primary" | "secondary" | "outline" | "ghost" | "danger"`, `loading`, `disabled`, and `icon`.
- **`Input`** (`@/components/ui/atoms/Input`): Supports labels, hints, error messages, and prefix/suffix slots.
- **`Avatar`** (`@/components/ui/atoms/Avatar`): Handles network images with initials fallback.
- **`Text`** (`@/components/ui/atoms/Text`): Standardized typography tokens (`h1`, `h2`, `h3`, `p1`, `p2`, `l1`, `l2`).
- **`toast`** (`@/components/primitives/toast`): Never use `Alert.alert` for user actions. Use `toast.success()`, `toast.error()`, or `toast.info()`.
- **`AppModal`** (`@/components/primitives/modal/AppModal`): Standard popup modal with backdrop dismiss and header controls.
- **`useAppDialog`** (`@/core/alert-dialog/useAppDialogStore`): Centralized confirmation dialogs.

## 3. Touchables & Interactive Elements (`Pressable`)

- **Prefer `Pressable` for new code:** Lower overhead in React 19 / New Architecture.
- **Always provide active feedback:** Pair with NativeWind `className="active:opacity-70 active:scale-[0.98]"`.
- **Android Dynamic Background Guard:** When applying dynamic `backgroundColor` on active states, always set `borderRadius` and `overflow: 'hidden'` both in styles and inline to prevent Android's native drawable from rendering sharp rectangular corners.

## 4. UI Feedback States & Screen Policy

| Component | Policy & Strict Usage |
| :--- | :--- |
| **`OfflineState`** | **STRICT RULE: ONLY permitted on `HomeScreen`.** The home screen is the root gateway. Sub-screens (Activity, Friends, Groups, Transactions) must NEVER show full-screen `OfflineState`. |
| **`EmptyState` (`type="error"`)** | Used on sub-screens when network or server queries fail. Pass `type="error"`, `actionLabel="Try Again"`, and `onAction={refetch}`. |
| **`EmptyState`** | Displayed in lists when `data.length === 0`. Must provide helpful illustration/icon and guidance text. |
| **`LoadingState` / Skeletons** | Displayed only on initial data fetch (`isLoading && !isRefetching`). Never replace existing list content with full-screen spinner during background refetching. |
