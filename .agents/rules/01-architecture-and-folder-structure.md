# Architecture & Folder Structure Guidelines

All code in `bahipen-app` must strictly follow this folder hierarchy and separation of concerns.

## 1. Directory Structure Overview

```
src/
├── components/                 # Global, domain-agnostic UI elements
│   ├── feedback/               # UI states (EmptyState, ErrorState, LoadingState, OfflineState)
│   ├── forms/                  # Form inputs (OtpInput, Inputs, Select)
│   ├── primitives/             # Low-level primitives (modal, bottom-sheet, toast, alert-dialog)
│   └── ui/                     # Design tokens & templates
│       ├── atoms/              # Text, Button, Input, Icon, Avatar, Badge, Spinner, Divider
│       ├── molecules/          # SearchBar, FilterBar, MetricCard, UserTile
│       ├── organisms/          # Header, DatePickerModal, MainTabs
│       └── templates/          # ScreenContainer, AppContainer, ScreenFooter, ScrollContainer, KeyboardContainer
├── core/                       # App foundation, singleton services & global state
│   ├── config/                 # React Query configuration and policies
│   ├── constants/              # Global constants, query keys, layout metrics (SAFE_AREA_CONFIG)
│   ├── hooks/                  # Global hooks (useTheme, useSafeAreaPadding, useAppQuery, useAppQClient, etc.)
│   ├── lib/                    # HTTP client (axios instance), logger
│   ├── navigation/             # Type-safe routing (routes.ts, paths.ts)
│   ├── providers/              # React context providers (ThemeProvider, etc.)
│   ├── store/                  # Zustand stores (auth.store, ocr.store, ui.store)
│   └── theme/                  # Design tokens, color palette, radius
├── features/                   # Self-contained business modules
└── types/                      # Shared TypeScript definitions
```

## 2. Feature Structure Rules

Each business domain resides inside `src/features/<feature-name>/` and must be structured as follows:

```
src/features/<feature-name>/
├── components/      # UI components exclusive to this feature
├── screens/         # Screens linked to expo-router
├── hooks/           # Domain hooks, queries, and mutations
├── types/           # Domain-specific TypeScript models
└── utils/           # Math calculations, string formatters, helpers
```

### Prohibitions
1. **Never put feature-specific UI in `src/components/`**: Only reusable, domain-agnostic widgets belong in `src/components/`.
2. **Never duplicate global UI components**: Always check `src/components/ui/atoms/`, `src/components/ui/templates/`, and `src/components/feedback/` before creating new inputs, buttons, containers, or state views.
3. **Circular Dependencies**: Features should communicate via global hooks, stores, or navigation routes. Never make deep cross-imports into private internal directories of other features.
4. **Templates Mandatory**: All new screens must use `<ScreenContainer>` as the root and `<ScreenFooter>` for fixed bottom CTA buttons.
