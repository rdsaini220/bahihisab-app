import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';
import { useTheme } from '@/core/hooks/useTheme';

interface AmbientLeafGradientProps {
  /**
   * 'card' — Unified BahiPen soft mint wash + subtle glow orb + delicate leaf silhouette.
   * 'forest' — Same glow orb + leaf composition in signature BahiHisab deep forest emerald.
   * 'hero' — BahiPen LandscapeBackground (sun + rolling mint hills + emerald sprout + birds).
   * 'screen' — BahiPen AuthLayout smooth vertical gradient (no hard cutoff).
   */
  variant?: 'card' | 'forest' | 'hero' | 'screen';
}

export const AmbientLeafGradient: React.FC<AmbientLeafGradientProps> = ({
  variant = 'card',
}) => {
  const { colors, isDark } = useTheme();
  const surface = isDark ? colors.dark.card : colors.card;

  if (variant === 'screen') {
    const screenColors: [string, string, string] = isDark
      ? [`${colors.primary}18`, colors.dark.background, colors.dark.background]
      : [`${colors.primary}16`, colors.background, colors.background];

    return (
      <View
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants">
        <LinearGradient
          colors={screenColors}
          locations={[0, 0.48, 1]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      </View>
    );
  }

  if (variant === 'hero') {
    const heroColors: [string, string] = isDark
      ? [colors.dark.card, colors.dark.background]
      : [colors.card, `${colors.primary}0C`];

    return (
      <View
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants">
        <LinearGradient
          colors={heroColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={StyleSheet.absoluteFill}
        />

        {/* Serene BahiPen-style LandscapeBackground (full-width rolling mint hills + warm sun + emerald sprout + distant birds) */}
        <View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: 230,
            opacity: isDark ? 0.72 : 0.92,
          }}>
          <Svg width="100%" height="100%" viewBox="0 0 390 230" preserveAspectRatio="xMaxYMax slice">
            <Circle
              cx="316"
              cy="76"
              r="30"
              fill={colors.warning}
              opacity={isDark ? 0.12 : 0.15}
            />
            <Path
              d="M0 166 Q78 122 152 150 T302 142 T390 124 L390 230 L0 230Z"
              fill={colors.primary}
              opacity={isDark ? 0.08 : 0.055}
            />
            <Path
              d="M0 212 Q120 156 218 166 T390 128 L390 230 L0 230Z"
              fill={colors.primary}
              opacity={isDark ? 0.14 : 0.1}
            />
            <Path
              d="M170 230 Q296 134 390 112 L390 230Z"
              fill={colors.primary}
              opacity={isDark ? 0.24 : 0.19}
            />
            <Path
              d="M352 140 Q339 98 358 50"
              stroke={colors.primary}
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
              opacity={isDark ? 0.7 : 0.62}
            />
            <Path
              d="M347 96 Q335 55 366 39 Q373 70 347 96Z"
              fill={colors.primary}
              opacity={isDark ? 0.65 : 0.56}
            />
            <Path
              d="M349 122 Q326 117 328 94 Q351 99 349 122Z"
              fill={colors.primary}
              opacity={isDark ? 0.48 : 0.38}
            />
            <Path
              d="M66 56 Q72 48 79 53 M80 76 Q86 70 91 75"
              stroke={colors.primary}
              strokeWidth="1.5"
              strokeLinecap="round"
              fill="none"
              opacity={isDark ? 0.38 : 0.3}
            />
          </Svg>
        </View>
      </View>
    );
  }

  // 'card' / 'forest': unified DNA from BahiPen SummaryCard, GroupSummaryCard, RemindersSummaryCard & ReportSummaryCard.
  // Soft diagonal wash + top-left ambient glow orb + delicate right-side botanical leaf silhouette.
  const isForest = variant === 'forest';
  const cardColors: [string, string, string] = isForest
    ? ['#052920', colors.secondary, colors.successDark]
    : isDark
      ? [colors.secondary, colors.dark.card, `${colors.primary}18`]
      : [`${colors.primary}10`, colors.card, `${colors.success}14`];

  const orbColor = isForest
    ? `${colors.highlight}16`
    : `${colors.primary}${isDark ? '18' : '12'}`;
  const leafTopColor = isForest ? colors.highlight : colors.success;
  const leafTopOpacity = isForest ? 0.16 : isDark ? 0.14 : 0.16;
  const hillOpacity = isForest ? 0.08 : isDark ? 0.05 : 0.04;
  const veinStroke = isForest ? colors.highlight : surface;
  const veinOpacity = isForest ? 0.24 : isDark ? 0.18 : 0.35;

  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <LinearGradient
        colors={cardColors}
        locations={[0, 0.55, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Soft feathered top ambient glow — zero hard oval edge */}
      <LinearGradient
        colors={[orbColor, 'transparent']}
        start={{ x: 0.25, y: 0 }}
        end={{ x: 0.65, y: 0.9 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Delicate low-opacity botanical leaf accent tucked cleanly on the right */}
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 360 190"
        preserveAspectRatio="xMaxYMid slice">
        <Defs>
          <SvgGradient id={isForest ? 'bahiForestLeaf' : 'bahiCardLeaf'} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={leafTopColor} stopOpacity={leafTopOpacity} />
            <Stop offset="1" stopColor={colors.primary} stopOpacity="0.02" />
          </SvgGradient>
        </Defs>
        <Path
          d="M210 190 C268 158 326 142 360 116 L360 190 Z"
          fill={leafTopColor}
          opacity={hillOpacity}
        />
        <Path
          d="M242 152 C248 92 288 54 334 54 C320 106 292 140 242 152 Z"
          fill={`url(#${isForest ? 'bahiForestLeaf' : 'bahiCardLeaf'})`}
        />
        <Path
          d="M242 152 Q278 104 316 70"
          stroke={veinStroke}
          strokeWidth="1"
          opacity={veinOpacity}
          fill="none"
        />
        <Path
          d="M332 192 C320 158 330 144 352 132 C356 160 346 180 332 192 Z"
          fill={`url(#${isForest ? 'bahiForestLeaf' : 'bahiCardLeaf'})`}
        />
      </Svg>
    </View>
  );
};
