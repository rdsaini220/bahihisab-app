import React, { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';
import { useTheme } from '@/core/hooks/useTheme';

/** Static vector decoration: no bitmap downloads or per-frame background work. */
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
          <LinearGradient id="splashWash" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0" stopColor={colors.primary} stopOpacity={isDark ? 0.12 : 0.045} />
            <Stop offset="0.45" stopColor={colors.primary} stopOpacity="0" />
            <Stop offset="1" stopColor={colors.primary} stopOpacity={isDark ? 0.14 : 0.055} />
          </LinearGradient>
          <LinearGradient id="splashTopRibbon" x1="0%" y1="100%" x2="100%" y2="0%">
            <Stop offset="0" stopColor={colors.primary} stopOpacity="0.28" />
            <Stop offset="0.55" stopColor={colors.primary} stopOpacity="0.43" />
            <Stop offset="1" stopColor={colors.finance.cash} stopOpacity="0.18" />
          </LinearGradient>
          <LinearGradient id="splashLeaf" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0" stopColor={colors.primary} stopOpacity="0.2" />
            <Stop offset="0.55" stopColor={colors.primary} stopOpacity="0.46" />
            <Stop offset="1" stopColor={colors.primary} stopOpacity="0.22" />
          </LinearGradient>
          <LinearGradient id="splashBottomFold" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0" stopColor={colors.primary} stopOpacity="0.42" />
            <Stop offset="0.42" stopColor={colors.finance.cash} stopOpacity="0.24" />
            <Stop offset="1" stopColor={colors.finance.cash} stopOpacity="0.045" />
          </LinearGradient>
          <LinearGradient id="splashTopFold" x1="0%" y1="100%" x2="80%" y2="0%">
            <Stop offset="0" stopColor={colors.primary} stopOpacity="0.16" />
            <Stop offset="0.6" stopColor={colors.primary} stopOpacity="0.075" />
            <Stop offset="1" stopColor={colors.primary} stopOpacity="0.015" />
          </LinearGradient>
          <LinearGradient id="splashBackFold" x1="0%" y1="100%" x2="100%" y2="0%">
            <Stop offset="0" stopColor={colors.finance.cash} stopOpacity="0.025" />
            <Stop offset="0.65" stopColor={colors.primary} stopOpacity="0.15" />
            <Stop offset="1" stopColor={colors.primary} stopOpacity="0.06" />
          </LinearGradient>
          <RadialGradient id="splashSoftWash" cx="45%" cy="55%" rx="65%" ry="65%">
            <Stop offset="0" stopColor={colors.finance.cash} stopOpacity="0.075" />
            <Stop offset="1" stopColor={colors.finance.cash} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Path d="M0 0H360V800H0Z" fill="url(#splashWash)" />
        <G opacity={isDark ? 0.65 : 1}>
          <Path
            d="M0 0H178C167 66 153 117 118 172C89 216 40 227 0 193Z"
            fill="url(#splashSoftWash)"
          />
          <Path d="M0 0H107C109 58 91 88 77 118C62 151 39 179 0 188Z" fill="url(#splashTopFold)" />
          <Path
            d="M107 0H174C156 42 119 67 87 82C104 52 109 26 107 0Z"
            fill={colors.primary}
            opacity="0.045"
          />
          <Path
            d="M0 136C25 112 53 100 81 94C73 119 65 144 49 161C35 176 18 184 0 188Z"
            fill="url(#splashTopRibbon)"
          />
          <Path
            d="M0 132C40 93 137 86 174 0"
            fill="none"
            stroke={colors.primary}
            strokeOpacity="0.48"
            strokeWidth="0.75"
          />
          <Path d="M106 110C105 93 115 83 132 74C131 93 124 103 106 110Z" fill="url(#splashLeaf)" />
          <Path d="M95 138C82 133 82 123 85 112C92 119 97 128 95 138Z" fill="url(#splashLeaf)" />
          {[0, 1, 2, 3].map((column) =>
            [0, 1, 2].map((row) => (
              <Circle
                key={`${column}-${row}`}
                cx={18 + column * 12}
                cy={54 + row * 12}
                r="1.8"
                fill={colors.primary}
                opacity="0.16"
              />
            ))
          )}
          <Path
            d="M0 800C46 713 134 680 216 662C275 650 304 579 360 586V800Z"
            fill="url(#splashSoftWash)"
          />
          <Path
            d="M174 800C177 740 214 698 267 668C294 653 305 621 325 604C336 594 350 589 360 587V800Z"
            fill="url(#splashBackFold)"
          />
          <Path
            d="M255 701C279 682 288 657 293 640C303 610 330 597 360 591V669C318 657 281 674 255 701Z"
            fill="url(#splashTopFold)"
          />
          <Path
            d="M25 800C56 733 114 688 186 694C263 700 316 727 360 751V800Z"
            fill={colors.finance.cash}
            opacity="0.055"
          />
          <Path
            d="M235 800C226 774 228 742 243 716C265 677 279 665 306 663C327 661 345 670 360 683V800Z"
            fill="url(#splashBottomFold)"
          />
          <Path
            d="M235 800C226 774 228 742 243 716C265 677 279 665 306 663C327 661 345 670 360 683"
            fill="none"
            stroke={isDark ? colors.dark.background : colors.background}
            strokeOpacity="0.7"
            strokeWidth="0.7"
          />
          <Path
            d="M25 800C56 733 114 688 186 694C263 700 316 727 360 751M255 701C287 683 287 651 302 627C317 606 339 599 360 597"
            fill="none"
            stroke={colors.primary}
            strokeOpacity="0.48"
            strokeWidth="0.75"
          />
          <Path
            d="M284 650C264 644 251 628 250 607C270 613 282 628 284 650Z"
            fill="url(#splashLeaf)"
          />
        </G>
      </Svg>
    </View>
  );
});

SplashBackdrop.displayName = 'SplashBackdrop';
