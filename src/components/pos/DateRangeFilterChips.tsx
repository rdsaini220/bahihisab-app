import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/components/ui/atoms/Text';
import { useTheme } from '@/core/hooks/useTheme';
import {
  formatDateRangeLabel,
  getCurrentFYLabel,
  resolveDateRangeValue,
  type CustomDateRange,
  type DateRangeParams,
  type DateRangePreset,
} from '@/core/utils/dateRange';
import { DateRangePickerSheet } from './DateRangePickerSheet';
import { cn } from '@/utils/cn';

export type { CustomDateRange, DateRangeParams, DateRangePreset };

export function resolveDateRange(
  preset: DateRangePreset,
  custom?: CustomDateRange | null
): DateRangeParams {
  return resolveDateRangeValue(preset, custom);
}

interface DateRangeFilterChipsProps {
  value: DateRangePreset;
  onChange: (next: DateRangePreset) => void;
  customRange?: CustomDateRange | null;
  onCustomRangeChange?: (range: CustomDateRange) => void;
  showAll?: boolean;
  showExtended?: boolean;
  className?: string;
}

export const DateRangeFilterChips: React.FC<DateRangeFilterChipsProps> = ({
  value,
  onChange,
  customRange,
  onCustomRangeChange,
  showAll = true,
  showExtended = true,
  className,
}) => {
  const { colors } = useTheme();
  const [pickerOpen, setPickerOpen] = useState(false);

  const presets: Array<{ key: DateRangePreset; label: string }> = [
    ...(showAll ? [{ key: 'all' as const, label: 'All Dates' }] : []),
    { key: 'today', label: 'Today' },
    { key: 'yesterday', label: 'Yesterday' },
    { key: '7d', label: '7D' },
    ...(showExtended
      ? [
          { key: '30d' as const, label: '30D' },
          { key: 'month' as const, label: 'This Month' },
          { key: 'last_month' as const, label: 'Last Month' },
          { key: 'quarter' as const, label: 'Quarter' },
          { key: 'year' as const, label: 'This Year' },
          { key: 'fy' as const, label: getCurrentFYLabel() },
        ]
      : [{ key: 'month' as const, label: 'This Month' }]),
  ];

  const customLabel =
    value === 'custom' && customRange?.date_from
      ? formatDateRangeLabel(customRange.date_from, customRange.date_to)
      : 'Custom';

  return (
    <View className={cn('shrink-0 flex-row items-center gap-2', className)}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="flex-1"
        contentContainerStyle={{ gap: 8, alignItems: 'center', paddingVertical: 2 }}>
        {presets.map((p) => {
          const active = value === p.key;
          return (
            <Pressable
              key={p.key}
              onPress={() => onChange(p.key)}
              className={cn(
                'min-h-9 items-center justify-center rounded-full border px-3.5 active:opacity-80',
                active ? 'border-secondary bg-secondary' : 'border-border bg-card'
              )}>
              <Text
                size="c1"
                className={cn('font-bold', active ? 'text-white' : 'text-foreground')}>
                {p.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {onCustomRangeChange && (
        <Pressable
          onPress={() => setPickerOpen(true)}
          className={cn(
            'min-h-9 shrink-0 flex-row items-center gap-1.5 rounded-full border px-3 active:opacity-80',
            value === 'custom' ? 'border-secondary bg-secondary' : 'border-primary/40 bg-emerald-soft'
          )}>
          <Ionicons
            name="calendar-outline"
            size={14}
            color={value === 'custom' ? '#FFFFFF' : colors.primary}
          />
          <Text
            size="c1"
            numberOfLines={1}
            className={cn(
              'font-bold',
              value === 'custom' ? 'text-white' : 'text-secondary dark:text-primary'
            )}>
            {customLabel}
          </Text>
        </Pressable>
      )}

      {onCustomRangeChange && (
        <DateRangePickerSheet
          visible={pickerOpen}
          initialRange={customRange}
          onClose={() => setPickerOpen(false)}
          onApply={(range) => {
            onCustomRangeChange(range);
            onChange('custom');
          }}
          onClearAll={showAll ? () => onChange('all') : undefined}
        />
      )}
    </View>
  );
};
