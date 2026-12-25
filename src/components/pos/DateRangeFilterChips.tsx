import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/atoms/Text';
import { cn } from '@/utils/cn';

export type DateRangePreset = 'all' | 'today' | 'yesterday' | '7d' | 'month';

export interface DateRangeParams {
  date_from?: string;
  date_to?: string;
}

const PRESETS: Array<{ key: DateRangePreset; label: string }> = [
  { key: 'all', label: 'All Dates' },
  { key: 'today', label: 'Today' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: '7d', label: 'Last 7 Days' },
  { key: 'month', label: 'This Month' },
];

function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function resolveDateRange(preset: DateRangePreset): DateRangeParams {
  if (preset === 'all') return {};
  const now = new Date();
  const todayStr = toISODate(now);
  if (preset === 'today') {
    return { date_from: todayStr, date_to: todayStr };
  }
  if (preset === 'yesterday') {
    const y = new Date(now);
    y.setDate(y.getDate() - 1);
    const yStr = toISODate(y);
    return { date_from: yStr, date_to: yStr };
  }
  if (preset === '7d') {
    const start = new Date(now);
    start.setDate(start.getDate() - 6);
    return { date_from: toISODate(start), date_to: todayStr };
  }
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  return { date_from: toISODate(monthStart), date_to: todayStr };
}

interface DateRangeFilterChipsProps {
  value: DateRangePreset;
  onChange: (next: DateRangePreset) => void;
  className?: string;
}

export const DateRangeFilterChips: React.FC<DateRangeFilterChipsProps> = ({
  value,
  onChange,
  className,
}) => (
  <View className={cn('shrink-0', className)}>
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: 8, alignItems: 'center', paddingVertical: 2 }}>
      {PRESETS.map((p) => {
        const active = value === p.key;
        return (
          <Pressable
            key={p.key}
            onPress={() => onChange(p.key)}
            className={cn(
              'min-h-9 items-center justify-center rounded-full border px-3.5 active:opacity-80',
              active ? 'border-secondary bg-secondary' : 'border-border bg-card'
            )}>
            <Text size="c1" className={cn('font-bold', active ? 'text-white' : 'text-foreground')}>
              {p.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  </View>
);
