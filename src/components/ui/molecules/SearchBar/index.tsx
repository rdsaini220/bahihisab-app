import React, { memo, useState } from 'react';
import { View, TextInput, TouchableOpacity, type TextInputProps } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { VALIDATION_LIMITS } from '@/core/constants/validation.constants';
import { useTheme } from '@/core/hooks/useTheme';
import { cn } from '@/utils/cn';
import { sanitizeInputText } from '@/utils/inputSanitizer';

export interface SearchBarProps extends TextInputProps {
  placeholder?: string;
  onClear?: () => void;
  value?: string;
  isDisabled?: boolean;
  /** Optional trailing icon button (e.g. barcode scanner) shown when clear button is hidden. */
  rightIcon?: React.ComponentProps<typeof Ionicons>['name'];
  onRightIconPress?: () => void;
  placeholderClassName?: string;
  className?: string;
  inputClassName?: string;
}

/**
 * Global theme-aware pill SearchBar used across ALL list/ledger screens in BahiHisab.
 * Pair with `useSearchQuery(search)` for 350ms debounce + min-3-character API calls.
 */
export const SearchBar = memo(
  ({
    placeholder = 'Search...',
    onClear,
    value = '',
    isDisabled = false,
    rightIcon,
    onRightIconPress,
    placeholderClassName = '',
    className = '',
    inputClassName = '',
    onChangeText,
    onFocus,
    onBlur,
    style,
    maxLength = VALIDATION_LIMITS.MAX_SEARCH_LENGTH,
    ...props
  }: SearchBarProps) => {
    const { colors } = useTheme();
    const [isFocused, setIsFocused] = useState(false);

    const handleChange = (text: string) => {
      onChangeText?.(sanitizeInputText(text, { maxLength }));
    };

    const handleClear = () => {
      if (onClear) {
        onClear();
      } else {
        onChangeText?.('');
      }
    };

    return (
      <View
        className={cn(
          'h-12 w-full flex-row items-center rounded-full border bg-card px-4',
          isFocused ? 'border-primary' : 'border-border',
          isDisabled ? 'opacity-50' : 'opacity-100',
          className || placeholderClassName
        )}>
        <Ionicons
          name="search-outline"
          size={18}
          color={isFocused ? colors.primary : colors.mutedForeground}
          style={{ marginRight: 8 }}
        />

        <TextInput
          {...props}
          editable={!isDisabled}
          placeholder={placeholder}
          placeholderTextColor={colors.mutedForeground}
          value={value}
          onChangeText={handleChange}
          maxLength={maxLength}
          returnKeyType={props.returnKeyType ?? 'search'}
          autoCorrect={props.autoCorrect ?? false}
          autoCapitalize={props.autoCapitalize ?? 'none'}
          onFocus={(e) => {
            if (isDisabled) return;
            setIsFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setIsFocused(false);
            onBlur?.(e);
          }}
          className={cn('text-foreground flex-1 py-0 font-sans text-sm', inputClassName)}
          style={[
            {
              textAlignVertical: 'center',
              includeFontPadding: false,
              color: colors.foreground,
            },
            style,
          ]}
        />

        {value && value.length > 0 && !isDisabled ? (
          <TouchableOpacity
            onPress={handleClear}
            activeOpacity={0.7}
            hitSlop={6}
            accessibilityLabel="Clear search"
            className="ml-1.5 h-8 w-8 items-center justify-center rounded-full">
            <Ionicons name="close-circle" size={18} color={colors.mutedForeground} />
          </TouchableOpacity>
        ) : rightIcon && onRightIconPress && !isDisabled ? (
          <TouchableOpacity
            onPress={onRightIconPress}
            activeOpacity={0.7}
            hitSlop={6}
            accessibilityLabel="Search action"
            className="ml-1.5 h-8 w-8 items-center justify-center rounded-full">
            <Ionicons name={rightIcon} size={19} color={colors.primary} />
          </TouchableOpacity>
        ) : null}
      </View>
    );
  }
);

SearchBar.displayName = 'SearchBar';
