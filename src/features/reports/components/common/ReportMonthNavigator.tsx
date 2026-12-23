import React from 'react';
import { View, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/components/ui/atoms/Text';
import {
  format,
  subMonths,
  addMonths,
  isSameMonth,
  startOfMonth,
  endOfMonth,
  isAfter,
  isBefore,
} from 'date-fns';
import { useTheme } from '@/core/hooks/useTheme';
import { DateRangeOption } from '@/features/reports/types';
import { cn } from '@/utils/cn';

interface ReportMonthNavigatorProps {
  currentDate: Date;
  onMonthChange: (start: Date, end: Date) => void;
  maxMonthsBack?: number;
  rangeOption?: DateRangeOption;
  periodText?: string;
  onSelectAllTime?: () => void;
  onOpenDatePicker?: () => void;
}

const ReportMonthNavigator = ({
  currentDate,
  onMonthChange,
  maxMonthsBack = 6,
  rangeOption = DateRangeOption.MONTH,
  periodText,
  onSelectAllTime,
  onOpenDatePicker,
}: ReportMonthNavigatorProps) => {
  const { colors, isDark } = useTheme();

  const now = new Date();
  const maxFutureDate = startOfMonth(now);
  const minPastDate = startOfMonth(subMonths(now, maxMonthsBack));

  const isSingleMonth = rangeOption === DateRangeOption.MONTH;
  const isAllTime = rangeOption === DateRangeOption.ALL_TIME;
  const isCustomOrMultiRange = !isSingleMonth;

  // Next is disabled when already at or after current month
  const isNextDisabled =
    isSameMonth(currentDate, maxFutureDate) || isAfter(currentDate, maxFutureDate);

  // Prev is disabled when already at or before minPastDate (max 6 months back)
  const isPrevDisabled =
    isSameMonth(currentDate, minPastDate) || isBefore(currentDate, minPastDate);

  const handlePrev = () => {
    if (isPrevDisabled) return;
    const newDate = subMonths(currentDate, 1);
    if (isBefore(startOfMonth(newDate), minPastDate)) return;
    onMonthChange(startOfMonth(newDate), endOfMonth(newDate));
  };

  const handleNext = () => {
    if (isNextDisabled) return;
    const newDate = addMonths(currentDate, 1);
    if (isAfter(startOfMonth(newDate), maxFutureDate)) return;
    onMonthChange(startOfMonth(newDate), endOfMonth(newDate));
  };

  // When All Time is selected, right segment displays the current month (e.g. 'October 2026')
  // When in custom range (and not All Time), displays custom range text
  const monthLabel =
    isCustomOrMultiRange && !isAllTime && periodText
      ? periodText
      : format(currentDate, 'MMMM yyyy');

  const getChevronColor = (disabled: boolean) => {
    if (disabled) {
      return isDark ? colors.gray[700] : colors.gray[400];
    }
    return isDark ? colors.gray[200] : colors.gray[800];
  };

  return (
    <View className="bg-background w-full px-3 py-1.5">
      {/* Outer Segmented Capsule Pill */}
      <View className="bg-muted/70 dark:bg-card/80 border-border/30 w-full flex-row items-center justify-between rounded-full border p-1">
        {/* Left: 'All time' Pill Segment */}
        <Pressable
          onPress={onSelectAllTime}
          className={cn(
            'will-change-variable h-10 items-center justify-center overflow-hidden rounded-full border px-4 py-1.5 active:opacity-75',
            isAllTime ? 'bg-primary border-primary shadow-xs' : 'border-transparent bg-transparent'
          )}>
          <Text
            className={cn(
              'will-change-variable text-xs',
              isAllTime ? 'text-primary-foreground font-black' : 'text-muted-foreground font-bold'
            )}>
            All time
          </Text>
        </Pressable>

        {/* Right: Month Navigation Pill Segment */}
        <View
          className={cn(
            'will-change-variable ml-2 h-10 flex-1 flex-row items-center justify-between overflow-hidden rounded-full border px-2 py-1',
            isSingleMonth || (isCustomOrMultiRange && !isAllTime)
              ? 'bg-card border-border/20 shadow-xs dark:bg-white/10'
              : 'border-transparent bg-transparent'
          )}>
          {/* Previous Month Chevron (Far Left) */}
          <Pressable
            onPress={handlePrev}
            disabled={isPrevDisabled}
            className={cn(
              'items-center justify-center rounded-full p-1.5',
              isPrevDisabled ? 'opacity-35' : 'active:scale-[0.96] active:opacity-60'
            )}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Ionicons name="chevron-back" size={16} color={getChevronColor(isPrevDisabled)} />
          </Pressable>

          {/* Month Label with dropdown (Centered - Opens Date Filter) */}
          <Pressable
            onPress={onOpenDatePicker}
            disabled={!onOpenDatePicker}
            className="flex-1 flex-row items-center justify-center gap-x-1 px-1 py-1 active:opacity-70">
            <Text
              className={cn(
                'will-change-variable text-center text-xs',
                isSingleMonth || (isCustomOrMultiRange && !isAllTime)
                  ? 'text-foreground font-bold'
                  : 'text-muted-foreground font-medium'
              )}
              numberOfLines={1}>
              {monthLabel}
            </Text>
            <Ionicons
              name="chevron-down"
              size={12}
              color={isDark ? colors.gray[400] : colors.gray[600]}
            />
          </Pressable>

          {/* Next Month Chevron (Far Right) */}
          <Pressable
            onPress={handleNext}
            disabled={isNextDisabled}
            className={cn(
              'items-center justify-center rounded-full p-1.5',
              isNextDisabled ? 'opacity-35' : 'active:scale-[0.96] active:opacity-60'
            )}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Ionicons name="chevron-forward" size={16} color={getChevronColor(isNextDisabled)} />
          </Pressable>
        </View>
      </View>
    </View>
  );
};

export default React.memo(ReportMonthNavigator);
