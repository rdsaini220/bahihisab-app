import React from 'react';
import { KeyboardAvoidingView, Platform, View, type KeyboardAvoidingViewProps } from 'react-native';
import { useKeyboardHeight } from '@/core/hooks/useKeyboardHeight';
import { cn } from '@/utils/cn';

interface KeyboardContainerProps extends KeyboardAvoidingViewProps {
  children: React.ReactNode;
  keyboardOffset?: number;
}

/**
 * Global keyboard-safe wrapper for normal full-screen forms.
 * Uses native padding on iOS and live keyboard height padding on Android.
 */
export const KeyboardContainer: React.FC<KeyboardContainerProps> = ({
  children,
  keyboardOffset,
  className,
  style,
  ...props
}) => {
  const keyboardHeight = useKeyboardHeight();
  const defaultOffset = Platform.OS === 'ios' ? 88 : 0;

  if (Platform.OS === 'android') {
    return (
      <View
        className={cn('flex-1', className)}
        style={[{ paddingBottom: keyboardHeight }, style]}
        {...props}>
        {children}
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior="padding"
      className={cn('flex-1', className)}
      keyboardVerticalOffset={keyboardOffset ?? defaultOffset}
      style={style}
      {...props}>
      {children}
    </KeyboardAvoidingView>
  );
};
