import React, { forwardRef, useState, useEffect } from 'react';
import { ScrollView, ScrollViewProps, Keyboard, Platform, StyleSheet, ViewStyle } from 'react-native';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { SAFE_AREA_CONFIG } from '@/core/constants/layout';
import { cn } from '@/utils/cn';

interface ScrollContainerProps extends ScrollViewProps {
  children: React.ReactNode;
  hasTabNavigation?: boolean; // If true, adds dynamic bottom padding for floating bottom tabs
  paddingBottomExtra?: number; // Additional extra bottom spacing when keyboard is closed
  horizontalPadding?: number; // Defaults to SAFE_AREA_CONFIG.SCREEN_PADDING_HORIZONTAL
  adjustPaddingForKeyboard?: boolean; // Dynamically increase padding when keyboard is visible
  keyboardPaddingExtra?: number; // Extra padding when keyboard is open
}

export const ScrollContainer = forwardRef<ScrollView, ScrollContainerProps>(
  (
    {
      children,
      hasTabNavigation = false,
      paddingBottomExtra = 0,
      horizontalPadding = SAFE_AREA_CONFIG.SCREEN_PADDING_HORIZONTAL,
      adjustPaddingForKeyboard = false,
      keyboardPaddingExtra = 180,
      contentContainerStyle,
      className,
      ...props
    },
    ref
  ) => {
    const { tabBarHeight, tabScrollPadding, normalScrollPadding } = useSafeAreaPadding();
    const [isKeyboardVisible, setKeyboardVisible] = useState(false);

    useEffect(() => {
      if (!adjustPaddingForKeyboard) return;

      const showListener = Keyboard.addListener(
        Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
        () => setKeyboardVisible(true)
      );
      const hideListener = Keyboard.addListener(
        Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
        () => setKeyboardVisible(false)
      );

      return () => {
        showListener.remove();
        hideListener.remove();
      };
    }, [adjustPaddingForKeyboard]);

    const activeExtraPadding = adjustPaddingForKeyboard && isKeyboardVisible
      ? keyboardPaddingExtra
      : paddingBottomExtra;

    const flattened = StyleSheet.flatten(contentContainerStyle) as ViewStyle | undefined;
    const callerPaddingBottom = flattened?.paddingBottom ?? flattened?.padding;
    const basePadding = hasTabNavigation ? tabScrollPadding : normalScrollPadding;

    const resolvedPaddingBottom =
      typeof callerPaddingBottom === 'number'
        ? callerPaddingBottom + (hasTabNavigation ? tabBarHeight : 0) + activeExtraPadding
        : basePadding + activeExtraPadding;

    return (
      <ScrollView
        ref={ref}
        showsVerticalScrollIndicator={false}
        className={cn('flex-1', className)}
        contentContainerStyle={[
          {
            flexGrow: 1,
          },
          contentContainerStyle,
          {
            paddingHorizontal: horizontalPadding,
            paddingBottom: resolvedPaddingBottom,
          },
        ]}
        {...props}
      >
        {children}
      </ScrollView>
    );
  }
);

ScrollContainer.displayName = 'ScrollContainer';
