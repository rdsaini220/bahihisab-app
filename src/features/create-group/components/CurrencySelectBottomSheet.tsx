import React from 'react';
import { View, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BottomSheetModal } from '@gorhom/bottom-sheet';

import { AppBottomSheet } from '@/components/primitives/bottom-sheet/AppBottomSheet';
import { CURRENCY_TYPES } from '../constants';
import { useTheme } from '@/core/hooks/useTheme';
import { Text } from '@/components/ui/atoms/Text';

interface CurrencySelectBottomSheetProps {
  sheetRef: React.RefObject<BottomSheetModal | null>;
  selectedCurrency: string;
  onSelectCurrency: (value: string) => void;
}

/**
 * BottomSheet component for choosing base currency of the group.
 */
export const CurrencySelectBottomSheet: React.FC<CurrencySelectBottomSheetProps> = ({
  sheetRef,
  selectedCurrency,
  onSelectCurrency,
}) => {
  const { colors: themeColors } = useTheme();

  return (
    <AppBottomSheet
      sheetRef={sheetRef}
      snapPoints={['50%']}
      title="Choose Base Currency"
    >
      <ScrollView showsVerticalScrollIndicator={false} className="w-full flex-1 mt-2">
        {CURRENCY_TYPES.map((item) => {
          const isSelected = selectedCurrency === item.value;
          return (
            <TouchableOpacity
              key={item.value}
              activeOpacity={0.7}
              onPress={() => {
                onSelectCurrency(item.value);
                sheetRef.current?.dismiss();
              }}
              className="flex-row items-center justify-between py-4 border-b border-border"
            >
              <View className="flex-row items-center">
                <View
                  className={`w-10 h-10 rounded-xl items-center justify-center ${isSelected ? 'bg-primary/10' : 'bg-muted' }`}
                >
                  <Text
                    className={`font-bold text-sm ${isSelected ? 'text-primary' : 'text-muted-foreground' }`}
                  >
                    {item.symbol}
                  </Text>
                </View>
                <Text
                  className={`text-sm ml-3.5 ${isSelected ? 'font-bold text-foreground' : 'text-muted-foreground' }`}
                >
                  {item.label} ({item.value})
                </Text>
              </View>

              {isSelected && <Ionicons name="checkmark" size={18} color={themeColors.primary} />}
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </AppBottomSheet>
  );
};
