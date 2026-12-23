import React, { useRef, useState } from 'react';
import { Control, Controller, FieldPath, FieldValues, useFormContext } from 'react-hook-form';
import { View } from 'react-native';
import PhoneInput from 'react-native-phone-input';
import { Text } from '@/components/ui/atoms/Text';
import { useTheme } from '@/core/hooks/useTheme';
import { cn } from '@/utils/cn';

interface FormPhoneInputProps<T extends FieldValues> {
  control?: Control<T>;
  name: FieldPath<T>;
  label?: string;
  placeholder?: string;
  defaultCode?: string;
  className?: string;
}

export const FormPhoneInput = <T extends FieldValues>({
  control,
  name,
  label,
  placeholder,
  defaultCode = 'in',
  className = '',
}: FormPhoneInputProps<T>) => {
  const phoneRef = useRef<PhoneInput>(null);
  const [isFocused, setIsFocused] = useState(false);
  const [maxLength, setMaxLength] = useState(13); // Default for 'in' (+91 + 10 digits = 13)
  const { isDark, colors } = useTheme();
  const methods = useFormContext();
  const activeControl = control || methods?.control;

  const handleSelectCountry = () => {
    const code = phoneRef.current?.getCountryCode();
    if (code) {
      setMaxLength(1 + code.toString().length + 10);
    }
  };

  return (
    <Controller
      control={activeControl as Control<T>}
      name={name}
      render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
        <View className={cn('mb-5', className)}>
          {label && (
            <Text className="text-sm font-semibold text-foreground mb-2 ml-1">
              {label}
            </Text>
          )}

          <View
            className={cn(
              'bg-card border rounded-sm h-16 justify-center px-4',
              error
                ? 'border-error'
                : isFocused
                  ? 'border-primary'
                  : 'border-border'
            )}
          >
            <PhoneInput
              ref={phoneRef}
              initialCountry={defaultCode.toLowerCase()}
              initialValue={value}
              onChangePhoneNumber={(val) => {
                const code = phoneRef.current?.getCountryCode() || '91';
                const prefix = `+${code}`;
                
                if (val.startsWith(prefix)) {
                  onChange(val);
                } else if (val === '' || val === '+') {
                  phoneRef.current?.setValue(prefix);
                  onChange(prefix);
                } else {
                  // Reject change if it tampers with the prefix
                  const safeValue = (value && value.startsWith(prefix)) ? value : prefix;
                  phoneRef.current?.setValue(safeValue);
                  onChange(safeValue);
                }
              }}
              onSelectCountry={handleSelectCountry}
              onPressFlag={() => {}}
              textProps={{
                maxLength: maxLength,
                placeholder: placeholder || "00000 00000",
                placeholderTextColor: colors.gray[500],
                onBlur: () => {
                  onBlur();
                  setIsFocused(false);
                },
                onFocus: () => setIsFocused(true),
              }}
              textStyle={{
                fontSize: 16,
                height: 50,
                color: isDark ? colors.white : colors.dark[1],
                backgroundColor: 'transparent',
              }}
              flagStyle={{
                width: 32,
                height: 22,
                borderRadius: 4,
                marginRight: 8,
              }}
            />
          </View>

          {error && (
            <Text className="text-xs text-error mt-1.5 ml-2 font-medium">
              {error.message}
            </Text>
          )}
        </View>
      )}
    />
  );
};
