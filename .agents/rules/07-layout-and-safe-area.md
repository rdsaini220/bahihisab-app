# Global Layout & Safe Area System Guidelines

Layout metrics, safe area insets, and scroll padding in `bahipen-app` must strictly adhere to the centralized layout system.

## 1. Single Source of Truth: `useSafeAreaPadding()`

Import from `@/core/hooks/useSafeAreaPadding` (or `@/core/hooks`):

```typescript
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';

const {
  headerTopPadding,       // insets.top + 4px header spacing
  tabBarHeight,           // Floating tab bar height
  tabScrollPadding,       // insets.bottom + tabBarHeight + 16px clearance
  normalScrollPadding,    // insets.bottom + 16px clearance
  footerBottomPadding,    // Safe padding for fixed ScreenFooter
  normalScrollStyle,      // Pre-built style: { paddingBottom: normalScrollPadding }
  tabScrollStyle,         // Pre-built style: { paddingBottom: tabScrollPadding }
  screenPaddingHorizontal,// 16px universal horizontal margin
} = useSafeAreaPadding();
```

## 2. Scrollable Lists & Containers Rule

Every scrollable container (`FlashList`, `FlatList`, `ScrollView`) must apply the centralized safe area style to its `contentContainerStyle`:

### A. Sub-Screens (Screens without bottom tab bar)
```tsx
const { normalScrollStyle } = useSafeAreaPadding();

<SafeFlashList
  data={items}
  renderItem={renderItem}
  contentContainerStyle={normalScrollStyle}
/>
```

### B. Tab Screens (Screens with bottom tab navigation)
```tsx
const { tabScrollStyle } = useSafeAreaPadding();

<SafeFlashList
  data={items}
  renderItem={renderItem}
  contentContainerStyle={tabScrollStyle}
/>
```

## 3. Fixed Bottom Action Bars (`ScreenFooter`)

Fixed CTA buttons (e.g. Save, Submit, Delete) must always be wrapped in `<ScreenFooter>` from `@/components/ui/templates/ScreenFooter`:
```tsx
import { ScreenFooter } from '@/components/ui/templates/ScreenFooter';
import { Button } from '@/components/ui/atoms/Button';

<ScreenFooter variant="card">
  <Button label="Save Changes" onPress={handleSave} loading={isPending} />
</ScreenFooter>
```
`ScreenFooter` automatically applies `useBottomSafePadding()`, ensuring the button floats safely above the home indicator / gesture bar on all iOS and Android devices.

## 4. 🚫 Strictly Forbidden Anti-Patterns

1. **Never hardcode bottom padding:**
   - ❌ `className="pb-24"`
   - ❌ `className="pb-20"`
   - ❌ `style={{ paddingBottom: 96 }}`
   Always use `normalScrollStyle` or `tabScrollStyle`.
2. **Never stack duplicate padding:**
   - Do not put `pb-24` on a tab wrapper AND another `pb-24` inside child list items.
3. **Never wrap scroll screens in `<SafeAreaView edges={['bottom']}>`:**
   - This creates double insets (68px+ dead space) and clips background colors above the device home bar. Wrap screens in `<ScreenContainer>` instead.
