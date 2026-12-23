import React from 'react';
import { View, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { AppBottomSheet } from '@/components/primitives/bottom-sheet/AppBottomSheet';
import { Text } from '@/components/ui/atoms/Text';
import { useTheme } from '@/core/hooks/useTheme';
import { CategoryIcon } from '@/features/category/components/CategoryIcon';
import { cn } from '@/utils/cn';

export interface SelectionOption {
  value: string;
  label: string;
  icon?: string;
  iconType?: string;
}

interface SelectionBottomSheetProps {
  sheetRef: React.RefObject<BottomSheetModal | null>;
  title: string;
  options: SelectionOption[];
  selectedValue: string;
  onSelect: (value: string) => void;
}

export const SelectionBottomSheet: React.FC<SelectionBottomSheetProps> = ({
  sheetRef,
  title,
  options,
  selectedValue,
  onSelect,
}) => {
  const { colors: themeColors } = useTheme();

  return (
    <AppBottomSheet
      sheetRef={sheetRef}
      snapPoints={['70%']}
      title={title}
    >
      <ScrollView showsVerticalScrollIndicator={false} className="w-full flex-1 mt-2">
        {options.map((item) => {
          const isSelected = selectedValue === item.value;
          return (
            <TouchableOpacity
              key={item.value}
              activeOpacity={0.7}
              onPress={() => {
                onSelect(item.value);
                sheetRef.current?.dismiss();
              }}
              className={cn("bg-muted rounded-md flex-row items-center justify-between py-4 px-4 mb-1",
                isSelected ? `border border-primary/40` : 'bg-muted'
              )}
            >
              <View className="flex-row items-center">
                <View
                  className={cn(`w-10 h-10 rounded-xl items-center justify-center`,
                    isSelected ? `bg-primary/10` : 'bg-muted'
                  )}
                >
                  <CategoryIcon
                    icon={item.icon || "apps-outline"}
                    iconType={item.iconType || (item.value === 'SETTLEMENT' ? 'MaterialCommunityIcons' : 'Ionicons')}
                    color={isSelected ? themeColors.primary : themeColors.gray[500]}
                    size={20}
                  />
                </View>
                <Text
                  className={cn('text-base ml-4 text-foreground', isSelected && 'font-bold')}
                >
                  {item.label}
                </Text>
              </View>

              {isSelected && <Ionicons name="checkmark-circle" size={24} color={themeColors.primary} />}
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </AppBottomSheet>
  );
};
