import React, { memo } from 'react';
import { View, Pressable, Keyboard } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/components/ui/atoms/Text';
import { useTheme } from '@/core/hooks/useTheme';
import { cn } from '@/utils/cn';

export interface SegmentedTabItem<T extends string = string> {
  value: T;
  label: string;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  badge?: number | string;
}

export interface SegmentedTabsProps<T extends string = string> {
  tabs: readonly SegmentedTabItem<T>[] | SegmentedTabItem<T>[];
  activeTab: T;
  onChange: (value: T) => void;
  /**
   * Layout of each tab item:
   * 'vertical' - Icon above label (standard for reports & group details)
   * 'horizontal' - Icon beside label or label-only (for pill capsules like header tabs)
   */
  layout?: 'vertical' | 'horizontal';
  /**
   * Shape of container & tabs:
   * 'rounded-2xl' - 16px outer, 12px (rounded-xl) inner
   * 'rounded-full' - pill capsule (rounded-full)
   */
  shape?: 'rounded-2xl' | 'rounded-full';
  className?: string;
  containerClassName?: string;
  tabClassName?: string;
  dismissKeyboard?: boolean;
}

/**
 * 🌟 Universal Segmented Tabs Molecule
 * Provides consistent class-based styling, border color, rounded corners,
 * and shadow across all app screens with `will-change-variable` to prevent
 * NativeWind variable remount lag.
 */
const SegmentedTabsComponent = <T extends string = string>({
  tabs,
  activeTab,
  onChange,
  layout = 'vertical',
  shape = 'rounded-2xl',
  className,
  containerClassName,
  tabClassName,
  dismissKeyboard = true,
}: SegmentedTabsProps<T>) => {
  const { colors, isDark } = useTheme();
  const mutedTextColor = isDark ? colors.dark.mutedForeground : colors.mutedForeground;

  return (
    <View className={cn('w-full', className)}>
      <View
        className={cn(
          'bg-muted border-border/50 flex-row items-center justify-between border p-1',
          shape === 'rounded-full' ? 'rounded-full' : 'rounded-2xl',
          containerClassName
        )}>
        {tabs.map((tab) => {
          const isActive = activeTab === tab.value;
          return (
            <Pressable
              key={tab.value}
              onPress={() => {
                if (dismissKeyboard) {
                  Keyboard.dismiss();
                }
                onChange(tab.value);
              }}
              hitSlop={4}
              className={cn(
                'will-change-variable flex-1 items-center justify-center overflow-hidden border active:opacity-75',
                shape === 'rounded-full' ? 'rounded-full' : 'rounded-xl',
                layout === 'vertical' ? 'flex-col px-0.5 py-1.5' : 'flex-row px-3 py-1.5',
                isActive
                  ? 'bg-card border-border/40 shadow-xs dark:border-white/15 dark:bg-white/15'
                  : 'border-transparent bg-transparent',
                tabClassName
              )}>
              {tab.icon && (
                <Ionicons
                  name={tab.icon}
                  size={layout === 'vertical' ? 16 : 14}
                  color={isActive ? colors.primary : mutedTextColor}
                  style={layout === 'horizontal' ? { marginRight: 6 } : undefined}
                />
              )}
              <Text
                numberOfLines={1}
                className={cn(
                  'will-change-variable text-center tracking-tight',
                  layout === 'vertical' ? 'mt-1 text-[10px]' : 'text-[11px]',
                  isActive ? 'text-foreground font-bold' : 'text-muted-foreground font-medium'
                )}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

export const SegmentedTabs = memo(SegmentedTabsComponent) as <T extends string = string>(
  props: SegmentedTabsProps<T>
) => React.ReactElement | null;
