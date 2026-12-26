import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Calendar, type DateData } from 'react-native-calendars';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/atoms/Button';
import { Text } from '@/components/ui/atoms/Text';
import { KeyboardSheet } from '@/components/ui/modals/KeyboardSheet';
import { useTheme } from '@/core/hooks/useTheme';
import {
  daysBetweenInclusive,
  formatDateRangeLabel,
  getCurrentFYRange,
  parseISODate,
  toISODate,
  type CustomDateRange,
} from '@/core/utils/dateRange';
import { cn } from '@/utils/cn';

interface DateRangePickerSheetProps {
  visible: boolean;
  initialRange?: CustomDateRange | null;
  onClose: () => void;
  onApply: (range: CustomDateRange) => void;
  onClearAll?: () => void;
}

function buildMarkedDates(
  start: string | null,
  end: string | null,
  accent: string,
  bandBg: string,
  bandText: string
): Record<string, Record<string, unknown>> {
  const out: Record<string, Record<string, unknown>> = {};
  if (!start) return out;
  if (!end || start === end) {
    out[start] = {
      startingDay: true,
      endingDay: true,
      color: accent,
      textColor: '#FFFFFF',
    };
    return out;
  }
  const s = start <= end ? start : end;
  const e = start <= end ? end : start;
  const cur = parseISODate(s);
  const endDate = parseISODate(e);
  let guard = 0;
  while (cur <= endDate && guard < 800) {
    const k = toISODate(cur);
    const isStart = k === s;
    const isEnd = k === e;
    out[k] = {
      startingDay: isStart,
      endingDay: isEnd,
      color: isStart || isEnd ? accent : bandBg,
      textColor: isStart || isEnd ? '#FFFFFF' : bandText,
    };
    cur.setDate(cur.getDate() + 1);
    guard += 1;
  }
  return out;
}

export const DateRangePickerSheet: React.FC<DateRangePickerSheetProps> = ({
  visible,
  initialRange,
  onClose,
  onApply,
  onClearAll,
}) => {
  const { colors, isDark } = useTheme();
  const todayIso = useMemo(() => toISODate(new Date()), []);
  const [startDate, setStartDate] = useState<string | null>(initialRange?.date_from ?? todayIso);
  const [endDate, setEndDate] = useState<string | null>(initialRange?.date_to ?? todayIso);
  const [calMonth, setCalMonth] = useState<string>(initialRange?.date_to ?? todayIso);

  useEffect(() => {
    if (visible) {
      const f = initialRange?.date_from ?? todayIso;
      const t = initialRange?.date_to ?? todayIso;
      setStartDate(f);
      setEndDate(t);
      setCalMonth(t);
    }
  }, [initialRange?.date_from, initialRange?.date_to, todayIso, visible]);

  const handleDayPress = (day: DateData) => {
    const d = day.dateString;
    if (!startDate || (startDate && endDate)) {
      setStartDate(d);
      setEndDate(null);
      return;
    }
    if (d < startDate) {
      setEndDate(startDate);
      setStartDate(d);
    } else {
      setEndDate(d);
    }
  };

  const applyShortcut = (from: string, to: string) => {
    setStartDate(from);
    setEndDate(to);
    setCalMonth(to);
  };

  const shiftYear = (delta: number) => {
    const d = parseISODate(calMonth);
    d.setFullYear(d.getFullYear() + delta);
    setCalMonth(toISODate(d));
  };

  const now = new Date();
  const currentYear = now.getFullYear();
  const fyNow = getCurrentFYRange(now);
  const fyPrev = getCurrentFYRange(new Date(currentYear - 1, now.getMonth(), 1));
  const d90 = new Date(now);
  d90.setDate(d90.getDate() - 89);

  const shortcuts = [
    { label: 'Last 90 Days', from: toISODate(d90), to: todayIso },
    { label: `Year ${currentYear}`, from: `${currentYear}-01-01`, to: todayIso },
    { label: `FY ${currentYear}-${String(currentYear + 1).slice(-2)}`, from: fyNow.date_from, to: fyNow.date_to },
    { label: `FY ${currentYear - 1}-${String(currentYear).slice(-2)}`, from: fyPrev.date_from, to: fyPrev.date_to },
  ];

  const resolvedEnd = endDate ?? startDate;
  const spanDays = startDate && resolvedEnd ? daysBetweenInclusive(startDate, resolvedEnd) : 0;

  const markedDates = useMemo(
    () =>
      buildMarkedDates(
        startDate,
        endDate,
        colors.secondary,
        isDark ? 'rgba(52, 211, 153, 0.22)' : 'rgba(0, 175, 102, 0.16)',
        isDark ? '#F9FAFB' : '#07382D'
      ),
    [colors.secondary, endDate, isDark, startDate]
  );

  const bgCard = isDark ? colors.dark.card : colors.card;
  const fgText = isDark ? colors.dark.foreground : colors.foreground;
  const mutedText = isDark ? colors.dark.mutedForeground : colors.mutedForeground;
  const displayedYear = parseISODate(calMonth).getFullYear();

  return (
    <KeyboardSheet
      visible={visible}
      onClose={onClose}
      header={
        <View className="mb-3 flex-row items-center justify-between border-b border-border/60 pb-3">
          <View className="flex-1 pr-2">
            <Text size="s2" className="font-bold text-foreground">
              Select Date Range
            </Text>
            <Text size="c1" variant="muted" className="mt-0.5">
              {startDate
                ? `${formatDateRangeLabel(startDate, resolvedEnd ?? startDate, true)} • ${spanDays} day${spanDays === 1 ? '' : 's'}`
                : 'Tap start & end date'}
            </Text>
          </View>
          <Pressable
            onPress={onClose}
            hitSlop={8}
            className="h-9 w-9 items-center justify-center rounded-full bg-muted active:opacity-70">
            <Ionicons name="close" size={18} color={fgText} />
          </Pressable>
        </View>
      }>
      {/* Quick Year / FY Shortcuts */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingBottom: 10 }}>
        {shortcuts.map((sc) => {
          const active = startDate === sc.from && endDate === sc.to;
          return (
            <Pressable
              key={sc.label}
              onPress={() => applyShortcut(sc.from, sc.to)}
              className={cn(
                'rounded-full border px-3 py-1.5 active:opacity-80',
                active ? 'border-secondary bg-secondary' : 'border-border bg-background'
              )}>
              <Text
                size="c1"
                className={cn('font-bold', active ? 'text-white' : 'text-foreground')}>
                {sc.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Year Jump Control */}
      <View className="mb-2 flex-row items-center justify-between rounded-xl border border-border/60 bg-background px-3 py-2">
        <Pressable
          onPress={() => shiftYear(-1)}
          className="flex-row items-center gap-1 rounded-lg px-2 py-1 active:opacity-70">
          <Ionicons name="chevron-back" size={16} color={colors.primary} />
          <Text size="c1" className="font-bold text-primary">
            {displayedYear - 1}
          </Text>
        </Pressable>
        <Text size="p2" className="font-bold text-foreground">
          {displayedYear}
        </Text>
        <Pressable
          onPress={() => shiftYear(1)}
          className="flex-row items-center gap-1 rounded-lg px-2 py-1 active:opacity-70">
          <Text size="c1" className="font-bold text-primary">
            {displayedYear + 1}
          </Text>
          <Ionicons name="chevron-forward" size={16} color={colors.primary} />
        </Pressable>
      </View>

      {/* Calendar Range Picker */}
      <Calendar
        key={calMonth.slice(0, 7)}
        current={calMonth}
        markingType="period"
        markedDates={markedDates}
        onDayPress={handleDayPress}
        onMonthChange={(m) => setCalMonth(m.dateString)}
        enableSwipeMonths
        theme={{
          calendarBackground: bgCard,
          textSectionTitleColor: mutedText,
          selectedDayBackgroundColor: colors.secondary,
          selectedDayTextColor: '#FFFFFF',
          todayTextColor: colors.primary,
          dayTextColor: fgText,
          textDisabledColor: isDark ? '#4B5563' : '#CBD5E1',
          monthTextColor: fgText,
          arrowColor: colors.primary,
          textDayFontWeight: '600',
          textMonthFontWeight: '700',
          textDayHeaderFontWeight: '600',
        }}
      />

      {/* Actions */}
      <View className="mt-4 flex-row gap-3 pb-1">
        {onClearAll && (
          <Button
            label="All Dates"
            variant="outline"
            onPress={() => {
              onClearAll();
              onClose();
            }}
            className="flex-1"
          />
        )}
        <Button
          label="Apply Range"
          disabled={!startDate}
          onPress={() => {
            if (!startDate) return;
            const finalEnd = endDate ?? startDate;
            onApply(
              startDate <= finalEnd
                ? { date_from: startDate, date_to: finalEnd }
                : { date_from: finalEnd, date_to: startDate }
            );
            onClose();
          }}
          className="flex-[1.6]"
        />
      </View>
    </KeyboardSheet>
  );
};
