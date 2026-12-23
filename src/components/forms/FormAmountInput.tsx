import React, { useState } from 'react';
import { View, TextInput } from 'react-native';
import { Control, Controller, FieldPath, FieldValues } from 'react-hook-form';
import { Text } from '@/components/ui/atoms/Text';
import { colors } from '@/core/theme/colors';
import { cn } from '@/utils/cn';
import { sanitizeInputText } from '@/utils/inputSanitizer';

interface FormAmountInputProps<T extends FieldValues> {
  control: Control<T>;
  name: FieldPath<T>;
  label?: string;
  placeholder?: string;
  className?: string;
}

const getAmountSizes = (len: number) => {
  if (len <= 6) return { text: 'text-4xl', symbol: 'text-4xl', height: 'h-14' };
  if (len <= 8) return { text: 'text-3xl', symbol: 'text-3xl', height: 'h-12' };
  return { text: 'text-2xl', symbol: 'text-2xl', height: 'h-10' };
};

export const FormAmountInput = <T extends FieldValues>({
  control,
  name,
  label,
  placeholder = '0.00',
  className = '',
}: FormAmountInputProps<T>) => {
  const [isFocused, setIsFocused] = useState(false);

  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => {
        const strVal = value === 0 ? '' : (value ? String(value) : '');
        const sizes = getAmountSizes(strVal.length);

        // Strictly lock native maxLength so the OS keyboard cannot type or blink any 10th digit
        const inputMaxLength = strVal.includes('.') ? strVal.indexOf('.') + 3 : 9;

        const handleChangeText = (text: string) => {
          let cleaned = sanitizeInputText(text, { noSpaces: true, fieldName: 'amount' });
          cleaned = cleaned.replace(/[^0-9.]/g, '');

          // Prevent multiple decimal dots
          const parts = cleaned.split('.');
          if (parts.length > 2) {
            cleaned = parts[0] + '.' + parts.slice(1).join('');
          }

          const currentParts = cleaned.split('.');
          let intPart = currentParts[0] || '';
          let decPart = currentParts.length > 1 ? currentParts[1] : undefined;

          // Gracefully clamp in case of clipboard paste
          if (intPart.length > 9) intPart = intPart.slice(0, 9);
          if (decPart !== undefined && decPart.length > 2) decPart = decPart.slice(0, 2);

          const finalVal = decPart !== undefined ? `${intPart}.${decPart}` : intPart;
          onChange(finalVal);
        };

        return (
          <View className={cn('mb-6', className)}>
            {label && (
              <Text className="text-sm font-semibold text-foreground mb-2 ml-1 text-center">
                {label}
              </Text>
            )}

            <View
              className={cn(
                'bg-card border rounded-lg p-6 items-center ',
                error
                  ? 'border-error'
                  : isFocused
                    ? 'border-primary'
                    : 'border-border'
              )}
            >
              <Text className="text-muted-foreground text-xs font-medium mb-1">
                Enter Amount
              </Text>

              <View className="flex-row items-center justify-center w-full">
                <Text className={cn('text-foreground font-bold mr-2', sizes.symbol)}>
                  ₹
                </Text>

                <TextInput
                  placeholder={placeholder}
                  placeholderTextColor={colors.gray[500]}
                  keyboardType="decimal-pad"
                  maxLength={inputMaxLength}
                  value={strVal}
                  onChangeText={handleChangeText}
                  onBlur={() => {
                    onBlur();
                    setIsFocused(false);
                  }}
                  onFocus={() => setIsFocused(true)}
                  selectionColor={colors.primary}
                  cursorColor={colors.primary}
                  className={cn(
                    'text-foreground font-sans font-bold min-w-[80px] max-w-[85%]',
                    sizes.text,
                    sizes.height
                  )}
                  style={{ textAlign: 'center', textAlignVertical: 'center', paddingVertical: 0 }}
                />
              </View>
            </View>

            {error && (
              <Text className="text-xs text-error mt-1.5 text-center font-medium">
                {error.message}
              </Text>
            )}
          </View>
        );
      }}
    />
  );
};

