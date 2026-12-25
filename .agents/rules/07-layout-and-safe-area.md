# Safe Area, Responsive & Tablet Layout (`bahihisab-app`)

## 1. Single Source of Truth: `useSafeAreaPadding()`
- Use `normalScrollStyle` on sub-screens (no bottom tab bar).
- Use `tabScrollStyle` on tab screens (`Home`, `Stock`, `Udhar`, `More`).
- Use `ScreenFooter` for fixed bottom action bars so CTAs never overlap Android gesture/3-button navigation bars or iOS home indicators.

## 2. Responsive & Tablet Support
- Design for 360dp small phones up to 768dp+ tablets.
- Pass `maxWidth={480}` (auth/OTP) or `maxWidth={640}` (forms/detail sheets) to `<AppContainer>` so layouts stay crisp and centered on tablets.
- Use flex/percentage widths and `useWindowDimensions()` rather than hardcoded phone-only pixel widths.

## 3. Forbidden Anti-Patterns
- Never hardcode `pb-24`, `pb-20`, or raw bottom pixel padding.
- Never stack duplicate bottom paddings across parent and child wrappers.
- Never wrap scrollable screens in `<SafeAreaView edges={['bottom']}>`.
