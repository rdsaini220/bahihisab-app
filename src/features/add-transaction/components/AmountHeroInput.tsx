import React, { memo } from 'react';
import { TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/core/hooks/useTheme';
import { AppPressable } from '@/components/ui/atoms/AppPressable';
import { Text } from '@/components/ui/atoms/Text';
import { cn } from '@/utils/cn';

interface AmountHeroInputProps {
  displayAmount: string;
  rawAmount: string;
  amountMaxLength: number;
  hasError?: boolean;
  autoFocus?: boolean;
  onChangeText: (text: string) => void;
  onBlurFormat: () => void;
  onClear: () => void;
}

const AmountHeroInputComponent: React.FC<AmountHeroInputProps> = ({
  displayAmount,
  rawAmount,
  amountMaxLength,
  hasError = false,
  autoFocus = false,
  onChangeText,
  onBlurFormat,
  onClear,
}) => {
  const { colors } = useTheme();

  return (
    <View className="mb-4">
      <View className="mb-1.5 flex-row items-center justify-between px-0.5">
        <Text
          variant="default"
          size="p2"
          className={cn('font-semibold', hasError ? 'text-error' : 'text-muted-foreground')}>
          Amount
        </Text>
        {hasError && (
          <Text size="l2" className="text-error text-xs font-bold">
            Required
          </Text>
        )}
      </View>

      <View
        className={cn(
          'bg-card flex-row items-center justify-between rounded-sm border px-3 py-2 shadow-2xs',
          hasError ? 'border-error' : 'border-border/80'
        )}>
        <View className="flex-1 flex-row items-center">
          <View className="bg-primary/10 border-primary/20 mr-3 h-10 w-10 items-center justify-center rounded-full border">
            <Text className="text-primary text-xl">₹</Text>
          </View>
          <TextInput
            placeholder="0.00"
            placeholderTextColor={colors.gray[400]}
            keyboardType="decimal-pad"
            value={displayAmount}
            autoFocus={autoFocus}
            maxLength={amountMaxLength}
            onChangeText={onChangeText}
            selectionColor={colors.primary}
            cursorColor={colors.primary}
            onBlur={onBlurFormat}
            style={{ paddingVertical: 0, textAlignVertical: 'center', height: 44 }}
            className="text-foreground flex-1 p-0 font-sans text-3xl font-extrabold"
          />
        </View>

        {rawAmount.length > 0 && (
          <AppPressable
            onPress={onClear}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            className="bg-muted h-7 w-7 items-center justify-center rounded-full">
            <Ionicons name="close" size={14} color={colors.gray[500]} />
          </AppPressable>
        )}
      </View>
    </View>
  );
};

export const AmountHeroInput = memo(AmountHeroInputComponent);
