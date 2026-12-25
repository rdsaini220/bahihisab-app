import React, { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from '@/core/hooks/useTheme';

/** Lightweight, theme-aware vector backdrop for BahiHisab Concept C splash screen. */
export const SplashBackdrop = memo(() => {
  const { colors, isDark } = useTheme();

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" viewBox="0 0 360 800" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <RadialGradient id="topGlow" cx="15%" cy="10%" rx="55%" ry="45%">
            <Stop offset="0" stopColor={colors.primary} stopOpacity={isDark ? 0.16 : 0.1} />
            <Stop offset="1" stopColor={colors.primary} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="bottomGlow" cx="85%" cy="90%" rx="55%" ry="45%">
            <Stop offset="0" stopColor={colors.highlight} stopOpacity={isDark ? 0.12 : 0.14} />
            <Stop offset="1" stopColor={colors.highlight} stopOpacity="0" />
          </RadialGradient>
          <LinearGradient id="cornerBand" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0" stopColor={colors.secondary} stopOpacity={isDark ? 0.35 : 0.05} />
            <Stop offset="1" stopColor={colors.primary} stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Rect width="360" height="800" fill="url(#topGlow)" />
        <Rect width="360" height="800" fill="url(#bottomGlow)" />
        <Circle cx="330" cy="70" r="110" fill="url(#cornerBand)" />
        <Circle cx="20" cy="730" r="130" fill="url(#cornerBand)" />
      </Svg>
    </View>
  );
});

SplashBackdrop.displayName = 'SplashBackdrop';
