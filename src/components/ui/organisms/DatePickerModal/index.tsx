import React, { useState, useMemo, useEffect, useCallback, memo, useRef } from 'react';
import { View, Modal, TouchableOpacity, ScrollView, FlatList, ListRenderItem } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  format,
  isSameDay,
  isSameMonth,
  addMonths,
  subMonths,
  isWithinInterval,
  startOfWeek,
  endOfWeek,
  getYear,
  setYear,
  setMonth,
  getMonth,
  isBefore,
  isAfter,
  startOfDay,
} from 'date-fns';

import { useTheme } from '@/core/hooks/useTheme';
import { cn } from '@/utils/cn';
import { Text } from '@/components/ui/atoms/Text';
import { Button } from '@/components/ui/atoms/Button';
import { SelectorButton } from './SelectorButton';

export type DateRange = { start: Date | null; end: Date | null };

export interface DatePickerModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  mode?: 'single' | 'range';
  initialDate?: Date;
  initialRange?: DateRange;
  initialPreset?: string;
  maxDate?: Date;
  minDate?: Date;
  onApplySingle?: (date: Date) => void;
  onApplyRange?: (range: DateRange, presetName?: string) => void;
}

type PickerPanel = 'calendar' | 'month' | 'year';

const YEAR_ROW_HEIGHT = 52;
const YEAR_COLS = 3;

function chunkYears(years: number[], cols = YEAR_COLS): number[][] {
  const rows: number[][] = [];
  for (let i = 0; i < years.length; i += cols) {
    rows.push(years.slice(i, i + cols));
  }
  return rows;
}

const getFinancialYear = () => {
  const today = new Date();
  const currentYear = today.getFullYear();
  const isBeforeApril = today.getMonth() < 3;
  const startYear = isBeforeApril ? currentYear - 1 : currentYear;
  return {
    start: new Date(startYear, 3, 1),
    end: new Date(startYear + 1, 2, 31),
  };
};

const PRESETS = [
  { label: 'All time', getValue: () => ({ start: null, end: null }) },
  {
    label: 'This month',
    getValue: () => ({ start: startOfMonth(new Date()), end: endOfMonth(new Date()) }),
  },
  {
    label: 'Last 3 months',
    getValue: () => ({ start: subMonths(new Date(), 3), end: new Date() }),
  },
  {
    label: 'Last 6 months',
    getValue: () => ({ start: subMonths(new Date(), 6), end: new Date() }),
  },
  {
    label: 'Last 12 months',
    getValue: () => ({ start: subMonths(new Date(), 12), end: new Date() }),
  },
  { label: 'Financial year', getValue: getFinancialYear },
  { label: 'Custom range', getValue: () => ({ start: null, end: null }) },
];

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const MONTH_SHORT = MONTHS.map((m) => m.substring(0, 3));

interface DayCellProps {
  day: Date;
  currentMonthDate: Date;
  mode: 'single' | 'range';
  selectedDate: Date | null;
  rangeStart: Date | null;
  rangeEnd: Date | null;
  maxDate?: Date;
  minDate?: Date;
  onPress: (day: Date) => void;
}

const DayCell = memo(
  ({
    day,
    currentMonthDate,
    mode,
    selectedDate,
    rangeStart,
    rangeEnd,
    maxDate,
    minDate,
    onPress,
  }: DayCellProps) => {
    const isCurrentMonth = isSameMonth(day, currentMonthDate);
    const isToday = isSameDay(day, new Date());

    let isSelected = false;
    let isStart = false;
    let isEnd = false;
    let isBetween = false;

    if (mode === 'single' && selectedDate) {
      isSelected = isSameDay(day, selectedDate);
      isStart = isSelected;
      isEnd = isSelected;
    } else if (mode === 'range' && rangeStart) {
      isStart = isSameDay(day, rangeStart);
      if (rangeEnd) {
        isEnd = isSameDay(day, rangeEnd);
        isBetween = isWithinInterval(day, { start: rangeStart, end: rangeEnd });
      } else {
        isEnd = isStart;
      }
      isSelected = isStart || isEnd || isBetween;
    }

    let isDisabled = false;
    const dayStart = startOfDay(day);
    if (maxDate && isAfter(dayStart, startOfDay(maxDate))) isDisabled = true;
    if (minDate && isBefore(dayStart, startOfDay(minDate))) isDisabled = true;

    return (
      <View className="relative h-11 w-[14.28%] items-center justify-center">
        {mode === 'range' && isBetween && (
          <View
            className={cn(
              'bg-primary/20 absolute top-1 bottom-1 h-9',
              isStart && !isEnd
                ? 'right-0 left-1/2'
                : isEnd && !isStart
                  ? 'right-1/2 left-0'
                  : isStart && isEnd
                    ? 'right-1/2 left-1/2'
                    : 'right-0 left-0'
            )}
          />
        )}

        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => onPress(day)}
          disabled={isDisabled}
          className={cn(
            'z-10 h-9 w-9 items-center justify-center rounded-full',
            (isStart || isEnd) && 'bg-primary shadow-sm',
            !isStart && !isEnd && isToday && 'border-primary bg-primary/10 border'
          )}>
          <Text
            className={cn(
              'text-[15px] font-medium',
              isDisabled
                ? 'text-muted-foreground/30'
                : isStart || isEnd
                  ? 'text-primary-foreground font-bold'
                  : !isCurrentMonth
                    ? 'text-muted-foreground/40'
                    : isBetween
                      ? 'text-foreground font-semibold'
                      : 'text-foreground',
              isToday && !(isStart || isEnd) && !isDisabled && 'text-primary'
            )}>
            {format(day, 'd')}
          </Text>
          {isToday && !(isStart || isEnd) && !isDisabled && (
            <View className="bg-primary absolute bottom-1 h-1 w-1 rounded-full" />
          )}
        </TouchableOpacity>
      </View>
    );
  }
);

export const DatePickerModal: React.FC<DatePickerModalProps> = memo(
  ({
    visible,
    onClose,
    title,
    mode = 'single',
    initialDate,
    initialRange,
    initialPreset,
    maxDate,
    minDate,
    onApplySingle,
    onApplyRange,
  }) => {
    const { colors, isDark } = useTheme();
    const insets = useSafeAreaInsets();

    const headerTitle = title?.trim() || (mode === 'range' ? 'Select Date Range' : 'Select Date');

    // Internal state
    const [currentMonthDate, setCurrentMonthDate] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState<Date | null>(initialDate || null);
    const [selectedRange, setSelectedRange] = useState<DateRange>({
      start: initialRange?.start || null,
      end: initialRange?.end || null,
    });

    const [activePreset, setActivePreset] = useState<string | null>(null);
    const [pickerPanel, setPickerPanel] = useState<PickerPanel>('calendar');
    const yearListRef = useRef<FlatList<number[]>>(null);

    // Sync state when modal opens
    useEffect(() => {
      if (visible) {
        if (mode === 'single' && initialDate) {
          setSelectedDate(initialDate);
          setCurrentMonthDate(initialDate);
          setActivePreset(null);
        } else if (mode === 'range') {
          if (initialPreset && initialPreset !== 'Custom range') {
            const preset = PRESETS.find((p) => p.label === initialPreset);
            if (preset) {
              const range = preset.getValue();
              setSelectedRange(range);
              setCurrentMonthDate(range.start || new Date());
              setActivePreset(initialPreset);
            } else if (initialRange?.start) {
              setSelectedRange(initialRange);
              setCurrentMonthDate(initialRange.start);
              setActivePreset(null);
            }
          } else if (initialRange?.start) {
            setSelectedRange(initialRange);
            setCurrentMonthDate(initialRange.start);
            setActivePreset('Custom range');
          } else {
            setCurrentMonthDate(new Date());
            setActivePreset(null);
          }
        } else {
          setSelectedDate(initialDate || null);
          setCurrentMonthDate(initialDate || new Date());
          setActivePreset(null);
        }
        setPickerPanel('calendar');
      }
    }, [visible, initialDate, initialRange, initialPreset, mode]);

    // Calendar days computation
    const daysInMonth = useMemo(() => {
      const start = startOfWeek(startOfMonth(currentMonthDate));
      const end = endOfWeek(endOfMonth(currentMonthDate));
      return eachDayOfInterval({ start, end });
    }, [currentMonthDate]);

    // 🚀 Start Year Logic: Starts from Current Year descending down to minDate (default 1950)
    const years = useMemo(() => {
      const endYear = maxDate
        ? getYear(maxDate)
        : new Date().getFullYear() + (mode === 'range' ? 5 : 0);
      const startYear = minDate ? getYear(minDate) : 2000;
      const from = Math.min(startYear, endYear);
      const to = Math.max(startYear, endYear);
      return Array.from({ length: to - from + 1 }, (_, i) => to - i); // Descending order starting from current year
    }, [minDate, maxDate, mode]);

    const yearRows = useMemo(() => chunkYears(years), [years]);

    const selectedYear = getYear(currentMonthDate);
    const selectedMonth = getMonth(currentMonthDate);

    const initialYearRowIndex = useMemo(() => {
      const idx = yearRows.findIndex((row) => row.includes(selectedYear));
      return idx >= 0 ? idx : 0;
    }, [yearRows, selectedYear]);

    const handleDayPress = useCallback(
      (day: Date) => {
        setActivePreset('Custom range');

        if (mode === 'single') {
          setSelectedDate(day);
        } else {
          setSelectedRange((prevRange) => {
            if (!prevRange.start || (prevRange.start && prevRange.end)) {
              return { start: day, end: null };
            } else {
              if (day < prevRange.start) {
                return { start: day, end: prevRange.start };
              } else {
                return { start: prevRange.start, end: day };
              }
            }
          });
        }
      },
      [mode]
    );

    const handleApply = () => {
      if (mode === 'single' && selectedDate && onApplySingle) {
        onApplySingle(selectedDate);
      } else if (mode === 'range' && onApplyRange) {
        if (activePreset === 'All time') {
          onApplyRange({ start: null, end: null }, 'All time');
        } else if (selectedRange.start) {
          const end = selectedRange.end || selectedRange.start;
          onApplyRange({ start: selectedRange.start, end }, activePreset || 'Custom range');
        }
      }
      onClose();
    };

    const handleClear = () => {
      setSelectedDate(null);
      setSelectedRange({ start: null, end: null });
      setActivePreset('Custom range');
      setPickerPanel('calendar');
    };

    const handlePresetSelect = (preset: (typeof PRESETS)[0]) => {
      setActivePreset(preset.label);
      setPickerPanel('calendar');
      if (preset.label !== 'Custom range') {
        const range = preset.getValue();
        setSelectedRange(range);
        setCurrentMonthDate(range.start || new Date());
      } else {
        setSelectedRange({ start: null, end: null });
      }
    };

    const toggleMonthPanel = () => {
      setPickerPanel((prev) => (prev === 'month' ? 'calendar' : 'month'));
    };

    const toggleYearPanel = () => {
      setPickerPanel((prev) => (prev === 'year' ? 'calendar' : 'year'));
    };

    const selectMonth = useCallback((monthIndex: number) => {
      setCurrentMonthDate((prev) => setMonth(prev, monthIndex));
      setPickerPanel('calendar');
    }, []);

    const selectYear = useCallback((year: number) => {
      setCurrentMonthDate((prev) => setYear(prev, year));
      setPickerPanel('calendar');
    }, []);

    const isMonthDisabled = useCallback(
      (monthIndex: number) => {
        const probe = startOfDay(setMonth(setYear(new Date(), selectedYear), monthIndex));
        const monthStart = startOfMonth(probe);
        const monthEnd = endOfMonth(probe);
        if (maxDate && isAfter(monthStart, startOfDay(maxDate))) return true;
        if (minDate && isBefore(monthEnd, startOfDay(minDate))) return true;
        return false;
      },
      [selectedYear, maxDate, minDate]
    );

    const renderYearRow: ListRenderItem<number[]> = useCallback(
      ({ item: row }) => (
        <View className="mb-2 flex-row gap-2" style={{ height: YEAR_ROW_HEIGHT - 8 }}>
          {row.map((y) => (
            <SelectorButton
              key={y}
              flex
              label={y}
              isSelected={selectedYear === y}
              onPress={() => selectYear(y)}
            />
          ))}
          {Array.from({ length: YEAR_COLS - row.length }).map((_, i) => (
            <View key={`pad-${i}`} className="flex-1" />
          ))}
        </View>
      ),
      [selectedYear, selectYear]
    );

    return (
      <Modal
        visible={visible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={onClose}>
        <View
          className="bg-background flex-1"
          style={{
            paddingTop: insets.top > 0 ? insets.top + 1 : 16,
            paddingBottom: Math.max(insets.bottom, 16),
          }}>
          {/* Header */}
          <View className="flex-row items-center justify-between px-5 pb-2">
            <Text size="s2" className="text-foreground font-bold">
              {headerTitle}
            </Text>
            <TouchableOpacity
              onPress={onClose}
              className="bg-muted h-8 w-8 items-center justify-center rounded-full">
              <Ionicons name="close" size={20} color={isDark ? 'white' : 'black'} />
            </TouchableOpacity>
          </View>

          <View className="flex-1 px-5">
            {/* Quick Presets (Only in Range mode) */}
            {mode === 'range' && pickerPanel === 'calendar' && (
              <View className="mb-3 flex-row flex-wrap gap-2 py-2">
                {PRESETS.map((preset) => {
                  const isActive = activePreset === preset.label;
                  return (
                    <TouchableOpacity
                      key={preset.label}
                      onPress={() => handlePresetSelect(preset)}
                      className={cn(
                        'rounded-lg border px-4 py-1',
                        isActive ? 'bg-primary border-primary' : 'bg-muted border-border'
                      )}>
                      <Text
                        size="l1"
                        className={cn(
                          'font-semibold',
                          isActive ? 'text-primary-foreground' : 'text-foreground'
                        )}>
                        {preset.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            {/* Calendar Header (Month/Year selectors) */}
            <View className="z-20 mb-3 flex-row items-center justify-between py-2">
              <TouchableOpacity
                onPress={() => {
                  setPickerPanel('calendar');
                  setCurrentMonthDate(subMonths(currentMonthDate, 1));
                }}
                disabled={pickerPanel !== 'calendar'}
                className={cn(
                  'bg-muted rounded-full p-2',
                  pickerPanel !== 'calendar' && 'opacity-40'
                )}>
                <Ionicons name="chevron-back" size={20} color={isDark ? 'white' : 'black'} />
              </TouchableOpacity>

              <View className="flex-row items-center gap-x-2">
                {/* Year Selector Button (LEFT) */}
                <TouchableOpacity
                  onPress={toggleYearPanel}
                  className={cn(
                    'flex-row items-center rounded-md border px-3 py-1.5',
                    pickerPanel === 'year'
                      ? 'bg-primary/10 border-primary'
                      : 'bg-muted border-transparent'
                  )}>
                  <Text className="text-foreground mr-1.5 text-base font-bold">
                    {format(currentMonthDate, 'yyyy')}
                  </Text>
                  <Ionicons
                    name={pickerPanel === 'year' ? 'caret-up' : 'caret-down'}
                    size={12}
                    color={colors.gray[500]}
                  />
                </TouchableOpacity>

                {/* Month Selector Button (RIGHT) */}
                <TouchableOpacity
                  onPress={toggleMonthPanel}
                  className={cn(
                    'flex-row items-center rounded-md border px-3 py-1.5',
                    pickerPanel === 'month'
                      ? 'bg-primary/10 border-primary'
                      : 'bg-muted border-transparent'
                  )}>
                  <Text className="text-foreground mr-1.5 text-base font-bold">
                    {format(currentMonthDate, 'MMMM')}
                  </Text>
                  <Ionicons
                    name={pickerPanel === 'month' ? 'caret-up' : 'caret-down'}
                    size={12}
                    color={colors.gray[500]}
                  />
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                onPress={() => {
                  setPickerPanel('calendar');
                  setCurrentMonthDate(addMonths(currentMonthDate, 1));
                }}
                disabled={pickerPanel !== 'calendar'}
                className={cn(
                  'bg-muted rounded-full p-2',
                  pickerPanel !== 'calendar' && 'opacity-40'
                )}>
                <Ionicons name="chevron-forward" size={20} color={isDark ? 'white' : 'black'} />
              </TouchableOpacity>
            </View>

            {/* Month Selector View (Height fits content) */}
            {pickerPanel === 'month' && (
              <View className="bg-card border-border/50 mb-4 self-stretch rounded-xl border p-3">
                <View className="mb-3 flex-row items-center justify-between px-1">
                  <Text className="text-muted-foreground text-xs font-bold tracking-wide uppercase">
                    Select Month
                  </Text>
                  <TouchableOpacity onPress={() => setPickerPanel('calendar')} hitSlop={8}>
                    <Text className="text-primary text-sm font-semibold">Done</Text>
                  </TouchableOpacity>
                </View>

                <View className="gap-2">
                  {[0, 1, 2, 3].map((row) => (
                    <View key={`month-row-${row}`} className="flex-row gap-2">
                      {[0, 1, 2].map((col) => {
                        const idx = row * 3 + col;
                        return (
                          <SelectorButton
                            key={MONTH_SHORT[idx]}
                            flex
                            label={MONTH_SHORT[idx]}
                            isSelected={selectedMonth === idx}
                            disabled={isMonthDisabled(idx)}
                            onPress={() => selectMonth(idx)}
                          />
                        );
                      })}
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* 🚀 Year Selector View (High-Performance 3-Column FlatList) */}
            {pickerPanel === 'year' && (
              <View className="bg-card border-border/50 flex-1 rounded-xl border p-3">
                <View className="mb-3 flex-row items-center justify-between px-1">
                  <Text className="text-muted-foreground text-xs font-bold tracking-wide uppercase">
                    Select Year
                  </Text>
                  <TouchableOpacity onPress={() => setPickerPanel('calendar')} hitSlop={8}>
                    <Text className="text-primary text-sm font-semibold">Done</Text>
                  </TouchableOpacity>
                </View>

                <FlatList
                  ref={yearListRef}
                  data={yearRows}
                  keyExtractor={(row) => row.join('-')}
                  renderItem={renderYearRow}
                  showsVerticalScrollIndicator
                  initialScrollIndex={initialYearRowIndex}
                  getItemLayout={(_, index) => ({
                    length: YEAR_ROW_HEIGHT,
                    offset: YEAR_ROW_HEIGHT * index,
                    index,
                  })}
                  onScrollToIndexFailed={({ index }) => {
                    requestAnimationFrame(() => {
                      yearListRef.current?.scrollToIndex({
                        index: Math.min(index, yearRows.length - 1),
                        animated: false,
                      });
                    });
                  }}
                  contentContainerStyle={{ paddingBottom: 12 }}
                  keyboardShouldPersistTaps="handled"
                />
              </View>
            )}

            {/* Main Days Calendar */}
            {pickerPanel === 'calendar' && (
              <ScrollView
                className="flex-1"
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled">
                <View className="mb-4 flex-row justify-between">
                  {['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'].map((day) => (
                    <View key={day} className="w-[14.28%] items-center">
                      <Text className="text-muted-foreground text-[10px] font-bold">{day}</Text>
                    </View>
                  ))}
                </View>

                <View className="flex-row flex-wrap">
                  {daysInMonth.map((day) => (
                    <DayCell
                      key={day.toISOString()}
                      day={day}
                      currentMonthDate={currentMonthDate}
                      mode={mode}
                      selectedDate={selectedDate}
                      rangeStart={selectedRange.start}
                      rangeEnd={selectedRange.end}
                      maxDate={maxDate}
                      minDate={minDate}
                      onPress={handleDayPress}
                    />
                  ))}
                </View>

                <View className="h-10" />
              </ScrollView>
            )}
          </View>

          {/* Footer */}
          <View className="bg-background px-5 py-4">
            <View className="bg-muted/40 border-border/30 mb-4 rounded-sm border p-3">
              <Text className="text-muted-foreground mb-2 text-[10px] font-bold tracking-wider uppercase">
                {mode === 'single' ? 'Selected Date' : 'Selected Range'}
              </Text>

              {mode === 'single' ? (
                <Text
                  className={cn(
                    'text-sm font-bold',
                    selectedDate ? 'text-primary' : 'text-muted-foreground/60'
                  )}>
                  {selectedDate ? format(selectedDate, 'dd MMMM yyyy') : 'No date selected'}
                </Text>
              ) : activePreset === 'All time' ? (
                <Text className="text-primary text-sm font-bold">All time (Full history)</Text>
              ) : (
                <View className="flex-row items-center justify-between">
                  <View className="flex-1">
                    <Text
                      className={cn(
                        'text-sm font-bold',
                        selectedRange.start ? 'text-primary' : 'text-muted-foreground/50'
                      )}>
                      {selectedRange.start
                        ? format(selectedRange.start, 'dd MMM yyyy')
                        : 'Start date'}
                    </Text>
                  </View>

                  <View className="w-8 items-center justify-center">
                    <Ionicons name="arrow-forward" size={16} color={colors.gray[400]} />
                  </View>

                  <View className="flex-1 items-end">
                    <Text
                      className={cn(
                        'text-sm font-bold',
                        selectedRange.end ? 'text-primary' : 'text-muted-foreground/50'
                      )}>
                      {selectedRange.end ? format(selectedRange.end, 'dd MMM yyyy') : 'End date'}
                    </Text>
                  </View>
                </View>
              )}
            </View>
            <View className="flex-row gap-3">
              <Button variant="secondary" onPress={handleClear} className="flex-1" label="Clear" />
              <Button variant="primary" onPress={handleApply} className="flex-1" label="Apply" />
            </View>
          </View>
        </View>
      </Modal>
    );
  }
);
