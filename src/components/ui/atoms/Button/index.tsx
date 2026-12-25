import React, { memo } from 'react';
import {
  Pressable,
  ActivityIndicator,
  View,
  StyleSheet,
  type GestureResponderEvent,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Text } from '@/components/ui/atoms/Text';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '@/core/hooks/useTheme';
import { cn } from '@/utils/cn';

export interface ButtonProps extends Omit<PressableProps, 'style' | 'children'> {
  label?: string;
  onPress?: (event?: GestureResponderEvent) => void | Promise<void>;
  variant?: 'primary' | 'secondary' | 'highlight' | 'outline' | 'ghost' | 'danger';
  className?: string;
  labelClassName?: string;
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  accessibilityRole?: 'button';
  accessibilityLabel?: string;
}

const GRADIENT_COLORS: Record<'primary' | 'danger', [string, string]> = {
  primary: ['#00C371', '#009E5B'],
  danger: ['#F75555', '#D93838'],
};

const VARIANT_CONTAINER_STYLES: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary: 'bg-primary',
  secondary: 'bg-secondary',
  highlight: 'bg-highlight',
  outline: 'bg-transparent border-[1.5px] border-border',
  ghost: 'bg-transparent',
  danger: 'bg-error',
};

const LABEL_STYLES: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary: 'text-white',
  secondary: 'text-white',
  highlight: 'text-highlight-foreground',
  outline: 'text-foreground',
  ghost: 'text-muted-foreground',
  danger: 'text-white',
};

const ButtonComponent: React.FC<ButtonProps> = ({
  label,
  onPress,
  variant = 'primary',
  className = '',
  labelClassName = '',
  loading = false,
  disabled = false,
  icon,
  leftIcon,
  rightIcon,
  children,
  style,
  accessibilityRole = 'button',
  accessibilityLabel,
  ...props
}) => {
  const { colors } = useTheme();
  const isInteractive = !disabled && !loading;

  const handlePress = (e: GestureResponderEvent) => {
    if (isInteractive) {
      onPress?.(e);
    }
  };

  const contentText = typeof children === 'string' ? children : label;
  const isGradient = variant === 'primary' || variant === 'danger';
  const isLightSurfaceVariant =
    variant === 'outline' || variant === 'ghost' || variant === 'highlight';
  const spinnerColor =
    variant === 'highlight'
      ? colors.highlightForeground
      : variant === 'outline' || variant === 'ghost'
        ? colors.foreground
        : colors.white;

  return (
    <Pressable
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel ?? contentText}
      accessibilityState={{
        disabled: !isInteractive,
        busy: Boolean(loading),
      }}
      android_ripple={
        isInteractive
          ? {
              color: isLightSurfaceVariant ? 'rgba(0, 0, 0, 0.06)' : 'rgba(255, 255, 255, 0.2)',
              borderless: false,
            }
          : undefined
      }
      onPress={handlePress}
      disabled={!isInteractive}
      style={style}
      className={cn(
        'relative min-h-13 flex-row items-center justify-center overflow-hidden rounded-2xl px-5',
        VARIANT_CONTAINER_STYLES[variant],
        !isInteractive && 'opacity-60',
        className
      )}
      {...props}>
      {({ pressed }) => {
        const showPressed = pressed && isInteractive;

        return (
          <>
            {/* Background Gradient for Primary & Danger */}
            {isGradient && (
              <LinearGradient
                colors={GRADIENT_COLORS[variant]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
            )}

            {/* Subtle glass reflection highlight overlay on press */}
            {showPressed && (
              <View
                pointerEvents="none"
                style={StyleSheet.absoluteFill}
                className={isLightSurfaceVariant ? 'bg-black/5' : 'bg-white/15'}
              />
            )}

            <View className="flex-row items-center justify-center">
              {loading ? (
                <ActivityIndicator color={spinnerColor} className="mr-2" />
              ) : (
                (leftIcon || icon) && <View className="mr-2">{leftIcon || icon}</View>
              )}

              {children && typeof children !== 'string' ? (
                children
              ) : contentText ? (
                <Text
                  size="p1"
                  className={cn(
                    'text-center font-bold tracking-tight',
                    LABEL_STYLES[variant],
                    labelClassName
                  )}>
                  {contentText}
                </Text>
              ) : null}

              {rightIcon && <View className="ml-2">{rightIcon}</View>}
            </View>
          </>
        );
      }}
    </Pressable>
  );
};

export const Button = memo(ButtonComponent);
