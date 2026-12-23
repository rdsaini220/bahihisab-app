import React, { useEffect } from 'react';
import {
  View,
  StyleSheet,
  type ViewStyle,
  type StyleProp,
  type DimensionValue,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
  interpolate,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '@/core/hooks/useTheme';
import { cn } from '@/utils/cn';

interface SkeletonProps {
  className?: string;
  style?: StyleProp<ViewStyle>;
  width?: DimensionValue;
  height?: DimensionValue;
  borderRadius?: number;
  children?: React.ReactNode;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  className = '',
  style,
  width,
  height,
  borderRadius,
  children,
}) => {
  const { isDark } = useTheme();
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withRepeat(
      withTiming(1, {
        duration: 1400,
        easing: Easing.inOut(Easing.ease),
      }),
      -1,
      false
    );
  }, [progress]);

  const animatedStyle = useAnimatedStyle(() => {
    const translateX = interpolate(progress.value, [0, 1], [-150, 150]);
    return {
      transform: [{ translateX }],
    };
  });

  const shimmerColors = isDark
    ? (['transparent', 'rgba(255, 255, 255, 0.08)', 'transparent'] as const)
    : (['transparent', 'rgba(255, 255, 255, 0.55)', 'transparent'] as const);

  const customStyle: ViewStyle = {
    overflow: 'hidden',
    position: 'relative',
    ...(width !== undefined ? { width } : {}),
    ...(height !== undefined ? { height } : {}),
    ...(borderRadius !== undefined ? { borderRadius } : {}),
  };

  return (
    <View
      style={[customStyle, style]}
      className={cn('bg-muted overflow-hidden rounded-md', className)}>
      <Animated.View style={[StyleSheet.absoluteFillObject, animatedStyle]}>
        <LinearGradient
          colors={shimmerColors}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
      {children}
    </View>
  );
};
