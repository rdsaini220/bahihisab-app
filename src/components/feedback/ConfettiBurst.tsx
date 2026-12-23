import React, { useEffect, useMemo } from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
  runOnJS,
  type SharedValue,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useCelebrationStore } from '@/core/store/celebration.store';
import { colors, financeColors } from '@/core/theme/colors';

const CONFETTI_COLORS = [
  colors.primary,
  financeColors.income,
  financeColors.loan,
  financeColors.investment,
  financeColors.settlement,
  financeColors.subscription,
  financeColors.expense,
  financeColors.transfer,
];

interface ParticleConfig {
  id: number;
  color: string;
  startX: number;
  targetX: number;
  targetY: number;
  rotation: number;
  scale: number;
  delay: number;
  width: number;
  height: number;
  isCircle: boolean;
}

const Particle: React.FC<{
  config: ParticleConfig;
  progress: SharedValue<number>;
}> = ({ config, progress }) => {
  const animatedStyle = useAnimatedStyle(() => {
    const p = progress.value;
    const currentX = config.startX + (config.targetX - config.startX) * p;
    const currentY = config.targetY * p;
    const opacity = p < 0.8 ? 1 : (1 - p) * 5;
    const rotate = `${config.rotation * p}deg`;

    return {
      transform: [
        { translateX: currentX },
        { translateY: currentY },
        { rotateZ: rotate },
        { scale: config.scale },
      ],
      opacity,
    };
  });

  return (
    <Animated.View
      style={[
        styles.particle,
        {
          backgroundColor: config.color,
          width: config.width,
          height: config.height,
          borderRadius: config.isCircle ? config.width / 2 : 2,
        },
        animatedStyle,
      ]}
    />
  );
};

export const ConfettiBurst: React.FC = () => {
  const { isActive, resetCelebration } = useCelebrationStore();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const progress = useSharedValue(0);

  const particles: ParticleConfig[] = useMemo(() => {
    return Array.from({ length: 42 }).map((_, i) => {
      const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
      const startX = screenWidth * 0.5 + (Math.random() - 0.5) * 80;
      const targetX = Math.random() * screenWidth;
      const targetY = screenHeight * 0.75 + Math.random() * (screenHeight * 0.25);
      const rotation = (Math.random() - 0.5) * 720;
      const scale = 0.7 + Math.random() * 0.6;
      const delay = Math.random() * 200;
      const width = 8 + Math.random() * 6;
      const height = 10 + Math.random() * 6;
      const isCircle = i % 4 === 0;

      return {
        id: i,
        color,
        startX,
        targetX,
        targetY,
        rotation,
        scale,
        delay,
        width,
        height,
        isCircle,
      };
    });
  }, [screenWidth, screenHeight]);

  useEffect(() => {
    if (isActive) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      progress.value = 0;
      progress.value = withTiming(
        1,
        {
          duration: 2600,
          easing: Easing.out(Easing.quad),
        },
        (finished) => {
          if (finished) {
            runOnJS(resetCelebration)();
          }
        }
      );
    }
  }, [isActive, progress, resetCelebration]);

  if (!isActive) return null;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFillObject} className="z-50">
      {particles.map((p) => (
        <Particle key={p.id} config={p} progress={progress} />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  particle: {
    position: 'absolute',
    top: 60,
    left: 0,
  },
});
