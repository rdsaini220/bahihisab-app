import React, { memo } from 'react';
import { ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/core/hooks/useTheme';
import { AppPressable } from '@/components/ui/atoms/AppPressable';
import { Text } from '@/components/ui/atoms/Text';
import { cn } from '@/utils/cn';

export interface FilterChipOption<T extends string = string> {
  value: T;
  label: string;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  iconColor?: string;
  count?: number;
}

export interface FilterChipBarProps<T extends string = string> {
  options: readonly FilterChipOption<T>[];
  selectedValue: T;
  onSelect: (value: T) => void;
  rightSlot?: React.ReactNode;
  contentHorizontalPadding?: number;
  className?: string;
}

function FilterChipBarComponent<T extends string = string>({
  options,
  selectedValue,
  onSelect,
  rightSlot,
  contentHorizontalPadding = 16,
  className,
}: FilterChipBarProps<T>) {
  const { colors, isDark } = useTheme();
  const mutedHex = isDark ? colors.dark.mutedForeground : colors.mutedForeground;

  return (
    <View className={cn('w-full flex-row items-center', className)}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: contentHorizontalPadding,
          paddingVertical: 6,
          gap: 8,
          alignItems: 'center',
        }}>
        {options.map((option) => {
          const isActive = selectedValue === option.value;
          return (
            <AppPressable
              key={option.value}
              onPress={() => onSelect(option.value)}
              haptic="selection"
              className={cn(
                'flex-row items-center rounded-full border px-3.5 py-1.5',
                isActive ? 'bg-primary border-primary' : 'bg-card border-border/70'
              )}>
              {option.icon && (
                <Ionicons
                  name={option.icon}
                  size={13}
                  color={isActive ? colors.primaryForeground : option.iconColor || mutedHex}
                  style={{ marginRight: 5 }}
                />
              )}
              <Text
                size="l2"
                className={cn(
                  'text-xs font-semibold',
                  isActive ? 'text-primary-foreground' : 'text-muted-foreground'
                )}>
                {option.label}
                {typeof option.count === 'number' ? ` (${option.count})` : ''}
              </Text>
            </AppPressable>
          );
        })}
      </ScrollView>
      {rightSlot && <View className="pr-4">{rightSlot}</View>}
    </View>
  );
}

export const FilterChipBar = memo(FilterChipBarComponent) as typeof FilterChipBarComponent;
