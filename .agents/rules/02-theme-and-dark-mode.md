# Theme & Dark Mode Support Rules

This app supports dynamic Light and Dark modes. Breaking dark mode or hardcoding colors is strictly forbidden.

## 1. Golden Rules of Theming
1. **Never use raw color hexes in layout classes**:
   - ❌ FORBIDDEN: `className="bg-white"`, `className="bg-black"`, `className="bg-[#141414]"`, `className="text-black"`
   -  MANDATORY: `className="bg-background"`, `className="bg-card"`, `className="text-foreground"`, `className="text-muted-foreground"`
2. **Never hardcode inline styles for theme colors**:
   - Use `useTheme()` when passing colors to SVG icons, Lucide/Ionicons, or React Native props:
     ```typescript
     import { useTheme } from '@/core/hooks/useTheme';
     const { colors, isDark } = useTheme();
     <Icon color={isDark ? colors.white : colors.gray[800]} />
     ```

## 2. NativeWind Semantic Classes Map

| UI Role | NativeWind Utility Class | Resolves Light | Resolves Dark |
| :--- | :--- | :--- | :--- |
| **Main Screen Background** | `bg-background` | `#FFFFFF` | `#141414` |
| **Card / Surface** | `bg-card` | `#FFFFFF` | `#1E1E1E` |
| **Input Background** | `bg-input` | `#EEEEEE` | `#1E1E1E` |
| **Secondary Container** | `bg-muted` | `#F5F5F5` | `#1E1E1E` |
| **Primary Text** | `text-foreground` | `#141414` | `#FFFFFF` |
| **Secondary / Subtext** | `text-muted-foreground` | `#757575` | `#8E8E93` |
| **Border / Divider** | `border-border` | `#E0E0E0` | `#38383A` |
| **Brand Primary Button** | `bg-primary text-primary-foreground` | `#00AF66` (White text) | `#00AF66` (White text) |
| **Error / Destructive** | `bg-error text-primary-foreground` | `#F75555` | `#F75555` |

## 3. Financial Category Tokens
Always use tokens from `colors.finance` located in `@/core/theme/colors`:
- `colors.finance.expense` / `expenseSoft` (`#F75555`)
- `colors.finance.income` / `incomeSoft` (`#00AF66`)
- `colors.finance.investment` / `investmentSoft` (`#1A96F0`)
- `colors.finance.loan` / `loanSoft` (`#FF981F`)
- `colors.finance.settlement` / `settlementSoft` (`#00BCD4`)

## 4. Class Name Merging
Always wrap combined or conditional class strings with `cn(...)` from `@/utils/cn`:
```tsx
import { cn } from '@/utils/cn';

<View className={cn(
  "p-4 rounded-2xl bg-card border border-border",
  isSelected && "border-primary bg-primary/10"
)} />
```
