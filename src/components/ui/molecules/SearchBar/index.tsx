import React, { memo, useState } from 'react';
import { View, TextInput, TouchableOpacity, TextInputProps } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/core/theme/colors';
import { cn } from '@/utils/cn';

// --- Interface ---
export interface SearchBarProps extends TextInputProps {
  placeholder?: string;
  onClear?: () => void; // Optional text clear callback
  value?: string;
  isDisabled?: boolean;
  placeholderClassName?: string; // Support style passing from ref SearchBar
  className?: string; // Container className
  inputClassName?: string; // TextInput specific className
}

export const SearchBar = memo(
  ({
    placeholder = 'Search...',
    onClear,
    value = '',
    isDisabled = false,
    placeholderClassName = '',
    className = '',
    inputClassName = '',
    onChangeText,
    onFocus,
    onBlur,
    ...props
  }: SearchBarProps) => {
    const [isFocused, setIsFocused] = useState(false);

    return (
      <View
        className={cn(
          'bg-muted h-14 w-full flex-row items-center rounded-full border px-4',
          isFocused ? 'border-primary' : 'border-border',
          isDisabled ? 'opacity-50' : 'opacity-100',
          className || placeholderClassName
        )}>
        {/* 1. Left Side: Search Icon */}
        <Ionicons name="search-outline" size={20} color={colors.gray[600]} className="mr-2" />

        {/* 2. Center: Input Field */}
        <TextInput
          editable={!isDisabled}
          placeholder={placeholder}
          placeholderTextColor={colors.gray[500]}
          value={value}
          onChangeText={onChangeText}
          onFocus={(e) => {
            if (isDisabled) return;
            setIsFocused(true);
            if (onFocus) onFocus(e);
          }}
          onBlur={(e) => {
            setIsFocused(false);
            if (onBlur) onBlur(e);
          }}
          className={cn('text-foreground ml-1 flex-1 py-0 font-sans text-base', inputClassName)}
          style={[{ textAlignVertical: 'center', includeFontPadding: false }, props.style]}
          {...props}
        />

        {/* 3. Right Side: Clear Button */}
        {value && value.length > 0 && onClear && !isDisabled && (
          <TouchableOpacity
            onPress={onClear}
            activeOpacity={0.7}
            className="active:bg-muted/80 ml-2 h-8 w-8 items-center justify-center rounded-full">
            <Ionicons name="close-circle" size={20} color={colors.gray[600]} />
          </TouchableOpacity>
        )}
      </View>
    );
  }
);

SearchBar.displayName = 'SearchBar';
