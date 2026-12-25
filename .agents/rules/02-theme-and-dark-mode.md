# Theme, Dark Mode, Spacing & Typography Rules (`bahihisab-app`)

## 1. Theme-Based Classes Only (Light & Dark Mode Parity)
- Never hardcode raw hex colors (`#fff`, `#000`, `bg-[#...]`, `text-black`, `bg-white`, `bg-black`) for layouts, cards, inputs, or text.
- Always use semantic NativeWind tokens: `bg-background`, `bg-card`, `bg-muted`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`, `bg-secondary`, `bg-highlight`, `text-highlight-foreground`, `bg-emerald-soft`, `bg-warning-soft`, `bg-error-soft`.
- *(Only exception: QR code quiet zone uses `bg-white` so dark-mode scanning remains reliable.)*
- Pass colors from `useTheme()` to `<Ionicons>`, SVGs, `RefreshControl`, and native props.
- Always merge conditional classes with `cn(...)` from `@/utils/cn`.

## 2. Stitch v2 Design Parity
- Visual reference for all 27 screens: `bahihisab-monorepo/docs/row/v2/stitch_bahihisab_pos_app_ui 2/`.
- Match layout, hierarchy, and spacing from the v2 HTML prototypes, **mapping all colors to semantic theme tokens** for crisp Light & Dark mode contrast.

## 3. Standard Tailwind Spacing Only (No Arbitrary Pixel Classes)
- Do **NOT** use `p-[20px]`, `px-[14px]`, `mt-[6px]`, `h-[52px]`, `text-[11px]`.
- Always use standard Tailwind scale tokens (`p-5`, `px-3.5`, `mt-1.5`, `min-h-12`). Add a semantic token first if a value is genuinely missing.

## 4. Typography via `<Text size="...">` Prop Only
- Always use `@/components/ui/atoms/Text` with the `size` prop (`d1`, `d2`, `h1`–`h4`, `s1`, `s2`, `p1`, `b1`, `p2`, `b2`, `l1`, `c1`, `l2`, `l3`).
- Never pass `text-xs`, `text-sm`, `text-lg`, or `text-[...px]` in `className`.
