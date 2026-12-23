import React, { useMemo, useState } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { AppBottomSheet } from '@/components/primitives/bottom-sheet/AppBottomSheet';
import { Text } from '@/components/ui/atoms/Text';
import { format, formatISO } from 'date-fns';
import { Calendar as RNCalendar, DateData } from 'react-native-calendars';
import { useBottomSafePadding } from '@/core/hooks/useBottomSafePadding';
import { useTheme } from '@/core/hooks/useTheme';

interface DateSelectBottomSheetProps {
  sheetRef: React.RefObject<BottomSheetModal | null>;
  selectedDate: string; // ISO String
  onSelect: (date: string) => void;
}

export const DateSelectBottomSheet: React.FC<DateSelectBottomSheetProps> = ({
  sheetRef,
  selectedDate,
  onSelect,
}) => {
  const { colors: themeColors, isDark } = useTheme();
  const bottomPadding = useBottomSafePadding(24);

  const initialDate = useMemo(() => {
    try {
      return new Date(selectedDate);
    } catch (e) {
      return new Date();
    }
  }, [selectedDate]);

  const [currentFullDate, setCurrentFullDate] = useState(initialDate);
  const calendarDate = format(currentFullDate, 'yyyy-MM-dd');

  const handleDayPress = (day: DateData) => {
    const newDate = new Date(currentFullDate);
    const [year, month, date] = day.dateString.split('-').map(Number);
    newDate.setFullYear(year);
    newDate.setMonth(month - 1);
    newDate.setDate(date);
    setCurrentFullDate(newDate);
  };

  const handleConfirm = () => {
    onSelect(formatISO(currentFullDate));
    sheetRef.current?.dismiss();
  };

  const markedDates = useMemo(() => {
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    const selectedStr = format(currentFullDate, 'yyyy-MM-dd');

    return {
      [todayStr]: {
        marked: true,
        dotColor: themeColors.primary,
        today: true
      },
      [selectedStr]: {
        selected: true,
        selectedColor: themeColors.primary,
        selectedTextColor: 'white',
        marked: selectedStr !== todayStr
      },
    };
  }, [currentFullDate, themeColors.primary]);

  return (
    <AppBottomSheet
      sheetRef={sheetRef}
      snapPoints={['75%']}
      title="Select Date & Time"
    >
      <View className="w-full flex-1">
        {/* 🗓️ Calendar Component */}
        <RNCalendar
          current={calendarDate}
          enableSwipeMonths={true}
          hideExtraDays={true}
          renderArrow={(direction: string) => (
            <View className="bg-muted p-2 rounded-full">
              <Ionicons
                name={direction === 'left' ? 'chevron-back' : 'chevron-forward'}
                size={20}
                color={themeColors.primary}
              />
            </View>
          )}
          markedDates={markedDates}
          onDayPress={handleDayPress}
          theme={{
            backgroundColor: 'transparent',
            calendarBackground: 'transparent',
            textSectionTitleColor: themeColors.gray[400],
            selectedDayBackgroundColor: themeColors.primary,
            selectedDayTextColor: themeColors.white,
            todayTextColor: themeColors.primary,
            dayTextColor: isDark ? themeColors.white : themeColors.gray[900],
            textDisabledColor: themeColors.gray[300],
            monthTextColor: themeColors.primary,
            indicatorColor: themeColors.primary,
            textMonthFontWeight: '800',
            textMonthFontSize: 18,
            textDayFontWeight: '600',
            textDayFontSize: 16,
            textDayHeaderFontWeight: '600',
            textDayHeaderFontSize: 13,
          }}
          style={{ width: '100%', borderRadius: 12 }}
        />

        {/* Footer Action */}
        <View
          className="mt-auto pt-4"
          style={{ paddingBottom: bottomPadding }}
        >
          <View className="flex-row justify-between items-center mb-4">
            <Text className="text-muted-foreground font-medium">Selected:</Text>
            <Text className="text-primary font-bold text-lg">
              {format(currentFullDate, 'EEE, dd MMM yyyy')}
            </Text>
          </View>

          <TouchableOpacity
            onPress={handleConfirm}
            activeOpacity={0.8}
            className="bg-primary py-4 rounded-2xl items-center"
          >
            <Text className="text-primary-foreground font-bold text-lg tracking-wide">
              Confirm Date
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </AppBottomSheet>
  );
};
