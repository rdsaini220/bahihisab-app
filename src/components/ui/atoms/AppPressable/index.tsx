import React, { memo, useCallback } from 'react';
import {
  Platform,
  Pressable,
  type GestureResponderEvent,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { cn } from '@/utils/cn';

export type AppPressableHaptic = 'none' | 'light' | 'medium' | 'selection';

export interface AppPressableProps extends Omit<PressableProps, 'style' | 'children'> {
  children: React.ReactNode;
  className?: string;
  style?: StyleProp<ViewStyle>;
  /** Controls active opacity feedback (`active:opacity-75`). Default: true */
  opacityFeedback?: boolean;
  /** Controls subtle press scale (`active:scale-[0.98]`). Default: true */
  scaleFeedback?: boolean;
  /** Optional haptic feedback fired before `onPress`. Default: 'none' */
  haptic?: AppPressableHaptic | boolean;
  /** Forces `overflow: 'hidden'` on Android to keep rounded corners crisp on pressed states. */
  clipOverflow?: boolean;
}

const triggerHaptic = (haptic: AppPressableHaptic | boolean | undefined) => {
  if (!haptic || haptic === 'none' || Platform.OS === 'web') return;

  try {
    if (haptic === 'selection') {
      void Haptics.selectionAsync();
      return;
    }
    const style =
      haptic === 'medium' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light;
    void Haptics.impactAsync(style);
  } catch {
    // Ignore haptic failures on unsupported hardware/simulators
  }
};

/**
 * Standardized React 19 `Pressable` wrapper for BahiHisab.
 * Enforces consistent active press feedback, optional haptics,
 * and Android rounded-corner overflow protection.
 */
const AppPressableComponent: React.FC<AppPressableProps> = ({
  children,
  className,
  style,
  disabled = false,
  opacityFeedback = true,
  scaleFeedback = true,
  haptic = 'none',
  clipOverflow = false,
  onPress,
  ...rest
}) => {
  const handlePress = useCallback(
    (event: GestureResponderEvent) => {
      if (disabled) return;
      triggerHaptic(haptic);
      onPress?.(event);
    },
    [disabled, haptic, onPress]
  );

  const feedbackClassName = !disabled
    ? cn(opacityFeedback && 'active:opacity-75', scaleFeedback && 'active:scale-[0.98]')
    : 'opacity-50';

  const resolvedStyle: StyleProp<ViewStyle> =
    clipOverflow && Platform.OS === 'android' ? [{ overflow: 'hidden' }, style] : style;

  return (
    <Pressable
      disabled={disabled}
      onPress={onPress ? handlePress : undefined}
      className={cn(feedbackClassName, className)}
      style={resolvedStyle}
      {...rest}>
      {children}
    </Pressable>
  );
};

export const AppPressable = memo(AppPressableComponent);
