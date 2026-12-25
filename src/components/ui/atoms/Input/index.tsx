import React, { useState, ComponentProps } from 'react';
import {
  KeyboardTypeOptions,
  Pressable,
  ReturnKeyTypeOptions,
  StyleProp,
  TextInput,
  TextInputProps,
  TextStyle,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/core/hooks/useTheme';
import { cn } from '@/utils/cn';

export interface InputProps {
  placeholder?: string;
  placeholderTextColor?: string;
  value: string;
  onChangeText: (text: string) => void;
  secureTextEntry?: boolean;
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  multiline?: boolean;
  numberOfLines?: number;
  maxLength?: number;
  onFocus?: () => void;
  onBlur?: () => void;
  onSubmitEditing?: () => void;
  returnKeyType?: ReturnKeyTypeOptions;
  textContentType?: TextInputProps['textContentType'];
  autoComplete?: TextInputProps['autoComplete'];
  editable?: boolean;

  // Slots and Icons
  leftIcon?: ComponentProps<typeof Ionicons>['name'];
  rightIcon?: ComponentProps<typeof Ionicons>['name'];
  onLeftIconPress?: () => void;
  onRightIconPress?: () => void;
  leftSlot?: React.ReactNode;
  rightSlot?: React.ReactNode;

  error?: boolean;
  className?: string;
  inputClassName?: string;
  inputStyle?: StyleProp<TextStyle>;
  autoFocus?: boolean;
}

export const Input: React.FC<InputProps> = ({
  placeholder,
  placeholderTextColor,
  value,
  onChangeText,
  secureTextEntry = false,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
  multiline = false,
  numberOfLines = 1,
  maxLength,
  onFocus,
  onBlur,
  onSubmitEditing,
  returnKeyType,
  textContentType,
  autoComplete,
  editable = true,
  leftIcon,
  rightIcon,
  onLeftIconPress,
  onRightIconPress,
  leftSlot,
  rightSlot,
  error = false,
  className = '',
  inputClassName = '',
  inputStyle,
  autoFocus = false,
}) => {
  const { colors, isDark } = useTheme();
  const [isFocused, setIsFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const isPassword = secureTextEntry;
  const actualSecureTextEntry = isPassword ? !showPassword : false;
  const iconColor = isDark ? colors.dark.mutedForeground : colors.mutedForeground;
  const resolvedPlaceholder =
    placeholderTextColor ?? (isDark ? colors.dark.mutedForeground : colors.mutedForeground);

  return (
    <View
      style={{
        paddingHorizontal: 16,
        paddingVertical: multiline ? 12 : 0,
      }}
      className={cn(
        'w-full flex-row items-center gap-2.5 overflow-hidden rounded-xl border bg-background',
        multiline ? 'min-h-24 items-start' : 'min-h-13',
        error ? 'border-error' : isFocused ? 'border-primary' : 'border-border',
        !editable && 'opacity-60',
        className
      )}>
      {leftSlot && <View className="shrink-0 justify-center">{leftSlot}</View>}

      {leftIcon && (
        <Pressable
          disabled={!onLeftIconPress}
          onPress={onLeftIconPress}
          hitSlop={6}
          className="shrink-0 items-center justify-center">
          <Ionicons name={leftIcon} size={20} color={isFocused ? colors.primary : iconColor} />
        </Pressable>
      )}

      <TextInput
        placeholder={placeholder}
        placeholderTextColor={resolvedPlaceholder}
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        secureTextEntry={actualSecureTextEntry}
        multiline={multiline}
        numberOfLines={multiline ? numberOfLines : 1}
        maxLength={maxLength}
        editable={editable}
        autoFocus={autoFocus}
        returnKeyType={returnKeyType}
        textContentType={textContentType}
        autoComplete={autoComplete}
        onSubmitEditing={onSubmitEditing}
        onFocus={() => {
          setIsFocused(true);
          onFocus?.();
        }}
        onBlur={() => {
          setIsFocused(false);
          onBlur?.();
        }}
        className={cn(
          'min-w-0 flex-1 bg-transparent font-sans text-base text-foreground',
          multiline ? 'min-h-18' : '',
          inputClassName
        )}
        style={[
          {
            paddingHorizontal: 0,
            paddingVertical: multiline ? 0 : 12,
            textAlignVertical: multiline ? 'top' : 'center',
            includeFontPadding: false,
          },
          inputStyle,
        ]}
      />

      {rightSlot && <View className="shrink-0 justify-center">{rightSlot}</View>}

      {isPassword ? (
        <Pressable
          onPress={() => setShowPassword((prev) => !prev)}
          hitSlop={6}
          className="shrink-0 items-center justify-center">
          <Ionicons
            name={showPassword ? 'eye-off-outline' : 'eye-outline'}
            size={20}
            color={iconColor}
          />
        </Pressable>
      ) : (
        rightIcon && (
          <Pressable
            disabled={!onRightIconPress}
            onPress={onRightIconPress}
            hitSlop={6}
            className="shrink-0 items-center justify-center">
            <Ionicons name={rightIcon} size={20} color={iconColor} />
          </Pressable>
        )
      )}
    </View>
  );
};
