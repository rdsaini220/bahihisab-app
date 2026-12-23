import React, { memo } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useTheme } from '@/core/hooks/useTheme';
import { cn } from '@/utils/cn';

interface LandscapeBackgroundProps {
  className?: string;
}

export const LandscapeBackground = memo(({ className }: LandscapeBackgroundProps) => {
  const { colors, isDark } = useTheme();
  return (
    <View
      pointerEvents="none"
      accessible={false}
      className={cn('absolute top-2 right-0 h-64 w-72 opacity-80', className)}>
      <Svg width="100%" height="100%" viewBox="0 0 280 220">
        <Circle cx="216" cy="77" r="31" fill={colors.finance.loan} opacity={0.1} />
        <Path
          d="M0 152 Q50 95 97 132 T181 135 T280 118 L280 220 L0 220Z"
          fill={colors.primary}
          opacity={isDark ? 0.07 : 0.06}
        />
        <Path
          d="M0 206 Q102 147 163 155 T280 122 L280 220 L0 220Z"
          fill={colors.primary}
          opacity={isDark ? 0.13 : 0.12}
        />
        <Path
          d="M116 220 Q214 128 280 108 L280 220Z"
          fill={colors.primary}
          opacity={isDark ? 0.22 : 0.24}
        />
        <Path
          d="M251 134 Q238 93 257 47"
          stroke={colors.primary}
          strokeWidth="3"
          fill="none"
          opacity="0.65"
        />
        <Path d="M246 93 Q234 53 264 37 Q271 67 246 93Z" fill={colors.primary} opacity="0.6" />
        <Path d="M248 117 Q226 112 228 90 Q250 95 248 117Z" fill={colors.primary} opacity="0.4" />
        <Path
          d="M135 45 Q141 37 148 42 M142 66 Q148 60 153 65"
          stroke={colors.primary}
          strokeWidth="1.5"
          fill="none"
          opacity="0.35"
        />
      </Svg>
    </View>
  );
});

LandscapeBackground.displayName = 'LandscapeBackground';
