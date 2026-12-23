import React, { memo } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { Calendar as RNCalendar, DateData } from 'react-native-calendars';
import { AppPressable } from '@/components/ui/atoms/AppPressable';
import { Text } from '@/components/ui/atoms/Text';
import { useTheme } from '@/core/hooks/useTheme';

interface ReminderDateSectionProps {
  dueDate: Date;
  reminderDate: Date;
  activeDatePicker: 'due' | 'reminder' | null;
  onTogglePicker: (picker: 'due' | 'reminder') => void;
  onSelectDate: (day: DateData) => void;
}

export const ReminderDateSection = memo(
  ({
    dueDate,
    reminderDate,
    activeDatePicker,
    onTogglePicker,
    onSelectDate,
  }: ReminderDateSectionProps) => {
    const { colors: themeColors, isDark } = useTheme();
    const mutedHex = isDark ? themeColors.dark.mutedForeground : themeColors.mutedForeground;
    const textHex = isDark ? themeColors.dark.foreground : themeColors.foreground;
    const activeCalendarDate = format(
      activeDatePicker === 'due' ? dueDate : reminderDate,
      'yyyy-MM-dd'
    );

    return (
      <>
        <View className="mb-5">
          <Text size="c1" variant="muted" className="mb-2 font-bold tracking-widest uppercase">
            Schedule & Due Dates
          </Text>

          <View className="border-border/45 bg-card overflow-hidden rounded-lg border">
            <AppPressable
              onPress={() => onTogglePicker('due')}
              haptic="selection"
              scaleFeedback={false}
              className="border-border/35 flex-row items-center justify-between border-b px-3.5 py-3">
              <View className="flex-row items-center">
                <View className="bg-primary-soft mr-3 h-9 w-9 items-center justify-center rounded-sm">
                  <Ionicons name="calendar-outline" size={18} color={themeColors.primary} />
                </View>
                <View>
                  <Text size="l2" variant="muted" className="font-medium">
                    Payment Due Date
                  </Text>
                  <Text size="b2" className="text-foreground mt-0.5 font-semibold">
                    {format(dueDate, 'EEE, dd MMM yyyy')}
                  </Text>
                </View>
              </View>
              <Ionicons
                name={activeDatePicker === 'due' ? 'chevron-up' : 'chevron-down'}
                size={16}
                color={mutedHex}
              />
            </AppPressable>

            <AppPressable
              onPress={() => onTogglePicker('reminder')}
              haptic="selection"
              scaleFeedback={false}
              className="flex-row items-center justify-between px-3.5 py-3">
              <View className="flex-row items-center">
                <View className="bg-loan-soft mr-3 h-9 w-9 items-center justify-center rounded-sm">
                  <Ionicons
                    name="notifications-outline"
                    size={18}
                    color={themeColors.finance.loan}
                  />
                </View>
                <View>
                  <Text size="l2" variant="muted" className="font-medium">
                    Send Notification Date
                  </Text>
                  <Text size="b2" className="text-foreground mt-0.5 font-semibold">
                    {format(reminderDate, 'EEE, dd MMM yyyy')}
                  </Text>
                </View>
              </View>
              <Ionicons
                name={activeDatePicker === 'reminder' ? 'chevron-up' : 'chevron-down'}
                size={16}
                color={mutedHex}
              />
            </AppPressable>
          </View>
        </View>

        {activeDatePicker && (
          <View className="bg-card border-border/45 mb-5 rounded-lg border p-3">
            <Text size="l1" variant="primary" className="mb-2 text-center font-bold">
              Select {activeDatePicker === 'due' ? 'Payment Due' : 'Notification'} Date
            </Text>
            <RNCalendar
              current={activeCalendarDate}
              enableSwipeMonths
              hideExtraDays
              onDayPress={onSelectDate}
              markedDates={{
                [activeCalendarDate]: {
                  selected: true,
                  selectedColor: themeColors.primary,
                },
              }}
              theme={{
                backgroundColor: 'transparent',
                calendarBackground: 'transparent',
                selectedDayBackgroundColor: themeColors.primary,
                selectedDayTextColor: themeColors.primaryForeground,
                todayTextColor: themeColors.primary,
                dayTextColor: textHex,
                textDisabledColor: mutedHex,
                textSectionTitleColor: mutedHex,
                arrowColor: themeColors.primary,
                monthTextColor: themeColors.primary,
                textMonthFontWeight: '700',
              }}
            />
          </View>
        )}
      </>
    );
  }
);

ReminderDateSection.displayName = 'ReminderDateSection';
