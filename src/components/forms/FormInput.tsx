import React from 'react';
import { View } from 'react-native';
import { Control, Controller, FieldPath, FieldValues, useFormContext } from 'react-hook-form';
import { Text } from '@/components/ui/atoms/Text';
import { Input, InputProps } from '../ui/atoms/Input';
import { cn } from '@/utils/cn';
import { sanitizeInputText } from '@/utils/inputSanitizer';

export interface FormInputProps<T extends FieldValues> extends Omit<InputProps, 'value' | 'onChangeText'> {
  control?: Control<T>;
  name: FieldPath<T>;
  label?: string;
  className?: string;
  /** Explicitly disallow all spaces (neither start, middle, nor end) */
  noSpaces?: boolean;
  /** Disable automatic input sanitization */
  disableSanitization?: boolean;
}

export const FormInput = <T extends FieldValues>({
  control,
  name,
  label,
  className = '',
  noSpaces,
  disableSanitization = false,
  ...props
}: FormInputProps<T>) => {
  const methods = useFormContext();
  const activeControl = control || methods?.control;

  return (
    <Controller
      control={activeControl as Control<T>}
      name={name}
      render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => {
        const handleChangeText = (text: string) => {
          const sanitized = disableSanitization
            ? text
            : sanitizeInputText(text, {
                fieldName: name,
                keyboardType: props.keyboardType,
                noSpaces,
              });
          onChange(sanitized);
        };

        return (
          <View className={cn('mb-5', className)}>
            {label && (
              <Text className="text-sm font-semibold text-foreground mb-2 ml-1">
                {label}
              </Text>
            )}

            <Input
              value={value === 0 ? '0' : (value ? String(value) : '')}
              onChangeText={handleChangeText}
              onBlur={onBlur}
              error={!!error}
              {...props}
            />

            {error && (
              <Text className="text-xs text-error mt-1.5 ml-2 font-medium">
                {error.message}
              </Text>
            )}
          </View>
        );
      }}
    />
  );
};
