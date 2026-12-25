# Global Components, Forms & Templates (`bahihisab-app`)

## 1. Screen Templates (Mandatory)
- `ScreenContainer` — root wrapper for every screen (no outer `<SafeAreaView edges={['bottom']}>`).
- `AppContainer` — universal horizontal padding (`SAFE_AREA_CONFIG.SCREEN_PADDING_HORIZONTAL`) + optional `maxWidth` centering for tablets/forms/auth screens.
- `ScreenFooter` — fixed bottom CTA bar with automatic Android/iOS bottom navigation inset clearance.
- `ScrollContainer` — scroll view pre-wired with `useSafeAreaPadding()`.

## 2. Reuse Global Atoms & Primitives
- **`Input`** (`@/components/ui/atoms/Input`): Use for form inputs so left/right padding (`px-4`), slot/icon gaps (`gap-2.5`), rounded-2xl chrome, focus/error borders, and Light/Dark placeholders stay consistent.
- **`Button`** (`@/components/ui/atoms/Button`): Primary/secondary/outline/ghost/danger + loading state.
- **`Text`** (`@/components/ui/atoms/Text`): Always pass `size="..."`.
- **`OTPInput`** (`@/components/ui/molecules/OTPInput`): Dynamic 4/6-digit OTP input with SMS autofill.
- **`toast`**, **`AppModal`**, **`useAppDialog`**, **`EmptyState`**, **`LoadingState`**.

## 3. Forms (React Hook Form + Zod)
- Use `react-hook-form` (`useForm`, `Controller`) with `zod` schemas in `src/features/<feature>/schemas/`.
- Derive TypeScript form & API payload types via `z.infer<typeof ...>` inside `types/`.

## 4. Feedback & Touchables
- Prefer `Pressable` with `active:opacity-75` / `active:scale-[0.98]`; add `overflow: 'hidden'` on Android rounded dynamic backgrounds.
- `OfflineState` is **ONLY** allowed on Home Dashboard; sub-screens use `EmptyState` (`type="error"`) with retry.
