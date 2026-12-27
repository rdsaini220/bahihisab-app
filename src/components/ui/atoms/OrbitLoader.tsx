import React, { memo, useEffect, useId } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Path, RadialGradient, Stop } from 'react-native-svg';
import { useTheme } from '@/core/hooks/useTheme';

interface OrbitLoaderProps {
  /** Outer diameter in px (default 112). */
  size?: number;
  /** Override primary accent color (defaults to active theme primary). */
  color?: string;
}

const BouncingDot: React.FC<{ delay: number; color: string }> = memo(({ delay, color }) => {
  const translateY = useSharedValue(0);

  useEffect(() => {
    translateY.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(-5, { duration: 300, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 300, easing: Easing.in(Easing.quad) }),
          withTiming(0, { duration: 380 })
        ),
        -1,
        false
      )
    );
    return () => cancelAnimation(translateY);
  }, [delay, translateY]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <Animated.View
      style={[
        {
          width: 6,
          height: 6,
          borderRadius: 3,
          backgroundColor: color,
        },
        style,
      ]}
    />
  );
});

BouncingDot.displayName = 'BouncingDot';

export const LoaderDots: React.FC<{ color?: string }> = memo(({ color }) => {
  const { colors } = useTheme();
  const dotColor = color ?? colors.primary;
  return (
    <View className="mt-5 flex-row items-center gap-1.5" accessibilityElementsHidden>
      <BouncingDot delay={0} color={dotColor} />
      <BouncingDot delay={150} color={dotColor} />
      <BouncingDot delay={300} color={dotColor} />
    </View>
  );
});

LoaderDots.displayName = 'LoaderDots';

/**
 * Exact React Native port of `connector-web-app-main/src/components/common/branded-loader.tsx`
 * (`variant="page"`), styled natively in BahiHisab's emerald primary theme.
 *
 * Proportions ensure zero overlap between the squircle tile corners and the inner ring:
 * - Outer spinning tapered arc: `r = 0.47 * size` (`1.8s` forward)
 * - Inner counter-rotating dashed ring: `r = 0.385 * size` (`28s` reverse)
 * - Center steady gradient squircle: `0.48 * size` (diagonal `0.68 * size < 0.77 * size` inner diameter!)
 */
export const OrbitLoader: React.FC<OrbitLoaderProps> = memo(({ size = 112, color }) => {
  const { colors, isDark } = useTheme();
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const glowId = `bhOrbitGlow-${uid}`;
  const outerArcId = `bhOuterArc-${uid}`;
  const accent = color ?? colors.primary;
  const tailAccent = isDark ? colors.highlight : '#34D399';

  const spinOuter = useSharedValue(0);
  const spinInner = useSharedValue(0);
  const pulse = useSharedValue(1);
  const sparkle = useSharedValue(0.35);

  useEffect(() => {
    spinOuter.value = withRepeat(
      withTiming(360, { duration: 1800, easing: Easing.linear }),
      -1,
      false
    );
    spinInner.value = withRepeat(
      withTiming(-360, { duration: 28000, easing: Easing.linear }),
      -1,
      false
    );
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.12, { duration: 850, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.94, { duration: 850, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );
    sparkle.value = withRepeat(
      withSequence(
        withTiming(0.85, { duration: 1000, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.28, { duration: 1000, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );
    return () => {
      cancelAnimation(spinOuter);
      cancelAnimation(spinInner);
      cancelAnimation(pulse);
      cancelAnimation(sparkle);
    };
  }, [pulse, sparkle, spinInner, spinOuter]);

  const outerStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spinOuter.value}deg` }],
  }));

  const innerStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spinInner.value}deg` }],
  }));

  const tileStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  const sparkleTopStyle = useAnimatedStyle(() => ({
    opacity: sparkle.value,
  }));

  const sparkleBottomStyle = useAnimatedStyle(() => ({
    opacity: 1.13 - sparkle.value,
  }));

  // Carefully proportioned so squircle diagonal never touches inner ring
  const tileSize = Math.round(size * 0.48);
  const iconSize = Math.round(tileSize * 0.54);
  const center = size / 2;
  const outerR = size * 0.47;
  const innerR = size * 0.385;
  const outerCirc = 2 * Math.PI * outerR;
  // Place orbiting bead right at the leading edge of the outer arc (42% of 360° = 151.2°)
  const arcFraction = 0.34;
  const beadAngleRad = ((-90 + arcFraction * 360) * Math.PI) / 180;
  const beadX = center + outerR * Math.cos(beadAngleRad);
  const beadY = center + outerR * Math.sin(beadAngleRad);

  return (
    <View
      style={{ width: size + 56, height: size + 16 }}
      className="items-center justify-center"
      accessibilityRole="progressbar"
      accessibilityLabel="Loading">
      {/* Subtle pulsing outline Sparkles (matching Lucide Sparkles in BrandedLoader) */}
      <Animated.View
        pointerEvents="none"
        style={[sparkleTopStyle, { position: 'absolute', top: 0, right: 6 }]}>
        <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
          <Path
            d="M12 3L13.9 8.9L20 11L13.9 13.1L12 19L10.1 13.1L4 11L10.1 8.9L12 3Z"
            stroke={accent}
            strokeOpacity={0.55}
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        style={[sparkleBottomStyle, { position: 'absolute', bottom: 4, left: 4 }]}>
        <Svg width={13} height={13} viewBox="0 0 24 24" fill="none">
          <Path
            d="M12 3L13.9 8.9L20 11L13.9 13.1L12 19L10.1 13.1L4 11L10.1 8.9L12 3Z"
            stroke={tailAccent}
            strokeOpacity={0.7}
            strokeWidth={1.9}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      </Animated.View>

      <View style={{ width: size, height: size }} className="items-center justify-center">
        {/* Soft circular radial glow strictly behind the orbital circle (matches ref image) */}
        <Svg
          width={size * 1.45}
          height={size * 1.45}
          style={{ position: 'absolute' }}
          pointerEvents="none">
          <Defs>
            <RadialGradient id={glowId} cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0%" stopColor={accent} stopOpacity={isDark ? '0.24' : '0.16'} />
              <Stop offset="55%" stopColor={accent} stopOpacity={isDark ? '0.10' : '0.06'} />
              <Stop offset="100%" stopColor={accent} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle
            cx={(size * 1.45) / 2}
            cy={(size * 1.45) / 2}
            r={(size * 1.45) / 2}
            fill={`url(#${glowId})`}
          />
        </Svg>

        {/* Faint full outer track ring */}
        <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
          <Circle
            cx={center}
            cy={center}
            r={outerR}
            stroke={accent}
            strokeOpacity={isDark ? 0.16 : 0.12}
            strokeWidth={1.25}
            fill="none"
          />
        </Svg>

        {/* Outer spinning ring — tapered emerald arc + glowing orbiting bead (1.8s forward) */}
        <Animated.View style={[StyleSheet.absoluteFill, outerStyle]}>
          <Svg width={size} height={size}>
            <Defs>
              <SvgGradient id={outerArcId} x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop offset="0%" stopColor={accent} stopOpacity="1" />
                <Stop offset="65%" stopColor={tailAccent} stopOpacity="0.45" />
                <Stop offset="100%" stopColor={tailAccent} stopOpacity="0" />
              </SvgGradient>
            </Defs>
            <Circle
              cx={center}
              cy={center}
              r={outerR}
              stroke={`url(#${outerArcId})`}
              strokeWidth={2}
              strokeLinecap="round"
              strokeDasharray={`${outerCirc * arcFraction} ${outerCirc}`}
              rotation={-90}
              origin={`${center}, ${center}`}
              fill="none"
            />
            <Circle cx={beadX} cy={beadY} r={7} fill={accent} fillOpacity={isDark ? 0.28 : 0.18} />
            <Circle cx={beadX} cy={beadY} r={3.5} fill={accent} />
          </Svg>
        </Animated.View>

        {/* Middle / second ring — DASHED border, slowly counter-rotating (2.6s+ reverse) */}
        <Animated.View style={[StyleSheet.absoluteFill, innerStyle]}>
          <Svg width={size} height={size}>
            <Circle
              cx={center}
              cy={center}
              r={innerR}
              stroke={accent}
              strokeOpacity={isDark ? 0.34 : 0.26}
              strokeWidth={1.3}
              strokeDasharray="4 5"
              fill="none"
            />
          </Svg>
        </Animated.View>

        {/* Static emerald gradient squircle tile — only the inner icon gently zooms */}
        <View
          style={{
            width: tileSize,
            height: tileSize,
            borderRadius: Math.round(tileSize * 0.3),
            shadowColor: accent,
            shadowOffset: { width: 0, height: 10 },
            shadowOpacity: isDark ? 0.38 : 0.28,
            shadowRadius: 18,
            elevation: 7,
          }}>
          <LinearGradient
            colors={isDark ? ['#00C978', '#057A50'] : ['#00AF66', '#10B981']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
              width: tileSize,
              height: tileSize,
              borderRadius: Math.round(tileSize * 0.3),
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            {/* Stacked layers icon — gentle zoom in/out inside steady tile */}
            <Animated.View style={tileStyle}>
              <Svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M12 3L3 7.5L12 12L21 7.5L12 3Z"
                  stroke="#FFFFFF"
                  strokeWidth={1.9}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <Path
                  d="M3 12L12 16.5L21 12"
                  stroke="#FFFFFF"
                  strokeWidth={1.9}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <Path
                  d="M3 16.5L12 21L21 16.5"
                  stroke="#FFFFFF"
                  strokeOpacity={0.82}
                  strokeWidth={1.9}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </Animated.View>
          </LinearGradient>
        </View>
      </View>
    </View>
  );
});

OrbitLoader.displayName = 'OrbitLoader';
