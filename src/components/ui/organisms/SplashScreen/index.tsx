import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, useWindowDimensions, View } from 'react-native';
import LogoSVG from '@/assets/logo/logo.svg';
import { Text } from '@/components/ui/atoms/Text';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { BRAND_CONFIG } from '@/core/config/brand';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import { getAppVersion } from '@/features/app-update/utils/appVersion';
import { SplashBackdrop } from './SplashBackdrop';

interface SplashScreenProps {
  /** Called once after the brand introduction; the caller controls app readiness. */
  onFinish: () => void;
  /** Minimum introduction duration in milliseconds. */
  duration?: number;
}

/**
 * BahiHisab Concept C Splash Screen — theme-aware (Light & Dark),
 * tablet-responsive, reduced-motion safe, zero legacy nib offsets.
 */
export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish, duration = 950 }) => {
  const { colors } = useTheme();
  const { footerStyle } = useSafeAreaPadding();
  const { width, height } = useWindowDimensions();
  const logoFrame = Math.min(Math.round(width * 0.28), height < 650 ? 92 : 112);
  const logoInner = Math.round(logoFrame * 0.72);

  const [reduceMotion, setReduceMotion] = useState<boolean | null>(null);
  const entrance = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const onFinishRef = useRef(onFinish);
  const finished = useRef(false);

  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  useEffect(() => {
    let active = true;
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
      if (active) setReduceMotion(enabled);
    });
    void AccessibilityInfo.isReduceMotionEnabled().then(
      (enabled) => {
        if (active) setReduceMotion((cur) => cur ?? enabled);
      },
      () => {
        if (active) setReduceMotion((cur) => cur ?? false);
      }
    );
    return () => {
      active = false;
      sub.remove();
    };
  }, []);

  useEffect(() => {
    if (reduceMotion === null) return;
    if (reduceMotion) {
      entrance.setValue(1);
      pulse.setValue(0);
      if (!finished.current) {
        finished.current = true;
        onFinishRef.current();
      }
      return;
    }

    const reveal = Animated.timing(entrance, {
      toValue: 1,
      duration: Math.min(620, Math.max(240, Math.round(duration * 0.7))),
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    const breathing = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 750,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 750,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    reveal.start();
    breathing.start();
    return () => {
      reveal.stop();
      breathing.stop();
    };
  }, [duration, entrance, pulse, reduceMotion]);

  useEffect(() => {
    if (reduceMotion) return;
    const timer = setTimeout(
      () => {
        if (finished.current) return;
        finished.current = true;
        onFinishRef.current();
      },
      Math.max(0, duration)
    );
    return () => clearTimeout(timer);
  }, [duration, reduceMotion]);

  return (
    <ScreenContainer includeSafeArea className="overflow-hidden">
      <SplashBackdrop />

      <AppContainer
        maxWidth={480}
        className="flex-1 items-center justify-center"
        accessibilityRole="progressbar"
        accessibilityLabel={`${BRAND_CONFIG.name} is starting`}
        accessibilityState={{ busy: true }}>
        {/* Concept C Brand Squircle */}
        <Animated.View
          style={{
            opacity: entrance,
            transform: [
              {
                scale: entrance.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.86, 1],
                }),
              },
            ],
          }}
          className="items-center">
          <View
            style={{ width: logoFrame, height: logoFrame }}
            className="items-center justify-center overflow-hidden rounded-3xl border border-border bg-card">
            <LogoSVG width={logoInner} height={logoInner} />
          </View>

          <Text size="d2" className="mt-5 font-bold tracking-tight text-foreground">
            {BRAND_CONFIG.namePrefix}
            <Text size="d2" className="font-bold tracking-tight text-primary">
              {BRAND_CONFIG.nameAccent}
            </Text>
          </Text>

          <Text size="p1" variant="muted" className="mt-1.5 text-center font-medium">
            Scan, Bill &amp; Grow Your Shop
          </Text>
          <View className="mt-3 rounded-full bg-emerald-soft px-3.5 py-1">
            <Text size="c1" variant="primary" className="font-bold">
              Works Offline • Free to Start
            </Text>
          </View>
        </Animated.View>

        {/* Subtle Brand Loading Dots */}
        <Animated.View
          style={{ opacity: entrance }}
          className="mt-10 flex-row items-center gap-2">
          {[0, 1, 2].map((idx) => (
            <Animated.View
              key={idx}
              className="h-2 w-2 rounded-full"
              style={{
                backgroundColor: idx === 1 ? colors.highlight : colors.primary,
                opacity: pulse.interpolate({
                  inputRange: [0, 0.5, 1],
                  outputRange: idx === 0 ? [1, 0.35, 1] : idx === 1 ? [0.4, 1, 0.4] : [0.3, 0.7, 1],
                }),
              }}
            />
          ))}
        </Animated.View>
      </AppContainer>

      <AppContainer maxWidth={480} className="items-center gap-1" style={footerStyle}>
        <Text variant="muted" size="l2" className="opacity-70">
          {getAppVersion()}
        </Text>
      </AppContainer>
    </ScreenContainer>
  );
};

SplashScreen.displayName = 'SplashScreen';
