import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  LayoutChangeEvent,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import LogoSVG from '@/assets/logo/logo.svg';
import { Text } from '@/components/ui/atoms/Text';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { APP_CONSTANTS } from '@/core/constants/app.constants';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import { SplashBackdrop } from './SplashBackdrop';
import { getAppVersion } from '@/features/app-update/utils/appVersion';

interface SplashScreenProps {
  /** Called once after the brand introduction; the caller controls app readiness. */
  onFinish: () => void;
  /** Minimum introduction duration in milliseconds. */
  duration?: number;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish, duration = 900 }) => {
  const { colors, isDark } = useTheme();
  const { footerStyle } = useSafeAreaPadding();
  const { width, height } = useWindowDimensions();
  const logoSize = Math.min(width * 0.58, height < 650 ? 164 : 224);
  const [wordmark, setWordmark] = useState({ width: 0, iCenter: 0 });
  const name = APP_CONSTANTS.APP_NAME;
  const iIndex = name.indexOf('i');
  const wordmarkReady = wordmark.width > 0 && wordmark.iCenter > 0;
  // The original SVG nib ends at (435, 975) in its 1024-square viewBox.
  const nibOffsetX = (435 / 1024 - 0.5) * logoSize;
  const logoOffsetX = wordmark.iCenter - wordmark.width / 2 - nibOffsetX;
  const logoRestY = (1 - 975 / 1024) * logoSize + 10;
  const handleWordmarkLayout = useCallback((event: LayoutChangeEvent) => {
    const { width: measuredWidth } = event.nativeEvent.layout;
    setWordmark((current) =>
      current.width === measuredWidth ? current : { ...current, width: measuredWidth }
    );
  }, []);
  const handleILayout = useCallback((event: LayoutChangeEvent) => {
    const { x, width: measuredWidth } = event.nativeEvent.layout;
    const iCenter = x + measuredWidth / 2;
    setWordmark((current) => (current.iCenter === iCenter ? current : { ...current, iCenter }));
  }, []);
  const [reduceMotion, setReduceMotion] = useState<boolean | null>(null);
  const entrance = useRef(new Animated.Value(0)).current;
  const breathe = useRef(new Animated.Value(0)).current;
  const onFinishRef = useRef(onFinish);
  const finished = useRef(false);

  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  useEffect(() => {
    let active = true;
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
      if (active) setReduceMotion(enabled);
    });
    void AccessibilityInfo.isReduceMotionEnabled().then(
      (enabled) => {
        if (active) setReduceMotion((current) => current ?? enabled);
      },
      () => {
        if (active) setReduceMotion((current) => current ?? false);
      }
    );
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    if (reduceMotion === null || !wordmarkReady) return;

    if (reduceMotion) {
      entrance.setValue(1);
      breathe.setValue(0);
      if (!finished.current) {
        finished.current = true;
        onFinishRef.current();
      }
      return;
    }

    const revealDuration = Math.min(720, Math.max(220, Math.round(duration * 0.8)));
    const reveal = Animated.timing(entrance, {
      toValue: 1,
      duration: revealDuration,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
      isInteraction: false,
    });
    const breathing = Animated.loop(
      Animated.sequence([
        Animated.timing(breathe, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
          isInteraction: false,
        }),
        Animated.timing(breathe, {
          toValue: 0,
          duration: 900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
          isInteraction: false,
        }),
      ])
    );
    reveal.start();
    breathing.start();

    return () => {
      reveal.stop();
      breathing.stop();
    };
  }, [reduceMotion, wordmarkReady, entrance, breathe, duration]);

  useEffect(() => {
    // This deadline is independent of hydration and callback identity changes.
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

  const logoOpacity = entrance.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, 1, 1],
  });
  const textOpacity = entrance.interpolate({
    inputRange: [0, 0.4, 1],
    outputRange: [0, 0, 1],
  });

  return (
    <ScreenContainer includeSafeArea className="overflow-hidden">
      <SplashBackdrop />
      <AppContainer
        className="flex-1 items-center justify-center"
        accessibilityRole="progressbar"
        accessibilityLabel={`${APP_CONSTANTS.APP_NAME} is starting`}
        accessibilityState={{ busy: true }}>
        <View className="w-full items-center">
          <View style={[styles.logoWindow, { height: logoSize + 16 }]}>
            <Animated.View
              style={[
                styles.logoStage,
                {
                  width: logoSize,
                  height: logoSize,
                  opacity: logoOpacity,
                  transform: [
                    { translateX: wordmarkReady ? logoOffsetX : 0 },
                    {
                      translateY: entrance.interpolate({
                        inputRange: [0, 1],
                        outputRange: [logoSize + 16, logoRestY],
                      }),
                    },
                  ],
                },
              ]}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants">
              {isDark && (
                <View
                  style={[
                    styles.logoSurface,
                    {
                      backgroundColor: colors.white,
                      borderRadius: logoSize * 0.24,
                      top: -logoSize * 0.1,
                      bottom: -logoSize * 0.1,
                      left: -logoSize * 0.1,
                      right: -logoSize * 0.1,
                    },
                  ]}
                />
              )}
              <LogoSVG width={logoSize} height={logoSize} />
            </Animated.View>
          </View>
          <View
            accessible
            accessibilityRole="text"
            accessibilityLabel={name}
            className="flex-row items-center"
            style={styles.wordmark}
            onLayout={handleWordmarkLayout}>
            <Text size="h1" className="font-bold tracking-tight">
              {name.slice(0, iIndex)}
            </Text>
            <View onLayout={handleILayout}>
              <Text size="h1" className="font-bold tracking-tight">
                {'\u0131'}
              </Text>
            </View>
            <Text size="h1" className="font-bold tracking-tight">
              {name.slice(iIndex + 1)}
            </Text>
          </View>
        </View>

        <Animated.View
          className="items-center"
          style={{
            opacity: textOpacity,
            transform: [
              { translateY: entrance.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) },
            ],
          }}>
          <Text size="p1" className="mt-3 text-center font-medium">
            Scan, Bill & Grow with BahiHisab.
          </Text>
          <Text variant="muted" size="p2" className="mt-1 text-center">
            Fast POS, Smart Stock & Instant UPI QR.
          </Text>
        </Animated.View>

        <Animated.View className="mt-9 items-center" style={{ opacity: textOpacity }}>
          <View className="flex-row gap-2">
            {[0, 1, 2, 3].map((index) => (
              <Animated.View
                key={index}
                style={[
                  styles.loadingDot,
                  {
                    backgroundColor: colors.primary,
                    opacity: breathe.interpolate({
                      inputRange: [0, 0.5, 1],
                      outputRange: index === 0 ? [1, 0.35, 1] : [0.2, 0.45, 0.2],
                    }),
                  },
                ]}
              />
            ))}
          </View>
        </Animated.View>
      </AppContainer>
      <AppContainer className="items-center gap-1" style={footerStyle}>
        <Text variant="muted" size="l2" className="opacity-60">
          {getAppVersion()}
        </Text>
      </AppContainer>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  logoWindow: { width: '100%', overflow: 'hidden', alignItems: 'center' },
  logoStage: { alignItems: 'center', justifyContent: 'center' },
  wordmark: { marginTop: -16, zIndex: 1 },
  // Keep the original dark strokes legible without changing the brand artwork.
  logoSurface: { ...StyleSheet.absoluteFillObject, opacity: 0.92 },
  loadingDot: { width: 7, height: 7, borderRadius: 4 },
});

SplashScreen.displayName = 'SplashScreen';
