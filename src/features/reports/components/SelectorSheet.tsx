import React, { useRef, memo } from 'react';
import { TouchableOpacity, View, FlatList } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { AppBottomSheet } from '@/components/primitives/bottom-sheet/AppBottomSheet';
import { Text } from '@/components/ui/atoms/Text';
import { useTheme } from '@/core/hooks/useTheme';

interface SelectorSheetProps {
  title: string;
  value: string;
  onValueChange: (value: string) => void;
  options: { label: string; value: string }[];
  trigger: React.ReactNode;
}

const SelectorSheet = ({ title, value, onValueChange, options, trigger }: SelectorSheetProps) => {
  const { colors } = useTheme();
  const sheetRef = useRef<BottomSheetModal>(null);

  const handleOpen = () => {
    sheetRef.current?.present();
  };

  return (
    <>
      <TouchableOpacity activeOpacity={0.7} onPress={handleOpen}>
        <View pointerEvents="none">{trigger}</View>
      </TouchableOpacity>

      <AppBottomSheet sheetRef={sheetRef} title={title} snapPoints={['55%']}>
        <FlatList
          data={options}
          keyExtractor={(item) => item.value}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => {
                onValueChange(item.value);
                sheetRef.current?.dismiss();
              }}
              className="border-border/40 flex-row items-center justify-between border-b py-4 active:opacity-70">
              <Text
                size="p1"
                className={
                  value === item.value
                    ? 'text-primary font-extrabold'
                    : 'text-foreground/80 font-semibold'
                }>
                {item.label}
              </Text>
              {value === item.value && (
                <View className="bg-primary/10 border-primary/20 rounded-full border p-1">
                  <Ionicons name="checkmark" size={16} color={colors.primary} />
                </View>
              )}
            </TouchableOpacity>
          )}
          showsVerticalScrollIndicator={false}
          className="w-full"
          contentContainerStyle={{ paddingBottom: 10 }}
        />
      </AppBottomSheet>
    </>
  );
};

export default memo(SelectorSheet);
