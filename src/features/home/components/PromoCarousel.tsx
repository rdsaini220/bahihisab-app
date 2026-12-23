import React, { memo, useCallback } from 'react';
import { View, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/core/hooks/useTheme';
import { Text } from '@/components/ui/atoms/Text';
import { Button } from '@/components/ui/atoms/Button';
import { SAFE_AREA_CONFIG } from '@/core/constants/layout';

interface PromoCarouselProps {
  onScanReceipt: () => void;
  onQuickSplit: () => void;
  onMonthlyBudget: () => void;
  onInviteFriends: () => void;
}

export const PromoCarousel = memo(({ onInviteFriends }: PromoCarouselProps) => {
  const { colors, isDark } = useTheme();
  const { width } = useWindowDimensions();
  const illustrationWidth = Math.min(
    (width - SAFE_AREA_CONFIG.SCREEN_PADDING_HORIZONTAL * 2) * 0.46,
    180
  );
  const handleInvite = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    onInviteFriends();
  }, [onInviteFriends]);

  return (
    <View className="bg-card mb-5 overflow-hidden rounded-md">
      <LinearGradient
        colors={
          isDark
            ? [colors.secondary, colors.dark.card, colors.secondary]
            : [`${colors.success}18`, colors.card, `${colors.success}38`]
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.card}>
        <View
          pointerEvents="none"
          style={StyleSheet.absoluteFill}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants">
          <Svg
            width="100%"
            height="100%"
            viewBox="0 0 360 140"
            preserveAspectRatio="xMidYMid slice">
            <Path
              d="M298 140 Q303 60 253 2"
              stroke={colors.primary}
              strokeWidth="1.5"
              opacity={0.1}
              fill="none"
            />
            <Path
              d="M289 75 Q246 64 230 19 Q284 34 289 75 Z"
              fill={colors.success}
              opacity={0.09}
            />
            <Path
              d="M299 100 Q300 38 360 10 Q358 72 299 100 Z"
              fill={colors.success}
              opacity={0.12}
            />
            <Path
              d="M275 48 Q244 15 249 0 L280 0 Q285 19 275 48 Z"
              fill={colors.success}
              opacity={0.08}
            />
            <Path
              d="M232 140 Q194 114 163 111 Q180 139 211 140 Z"
              fill={colors.primary}
              opacity={0.1}
            />
          </Svg>
          <Image
            source={require('@/assets/images/home/invite-friends.webp')}
            contentFit="contain"
            style={[
              styles.illustration,
              { width: illustrationWidth, height: illustrationWidth * 0.78 },
            ]}
          />
        </View>

        <Text size="s2" className="text-primary font-bold">
          Invite friends
        </Text>
        <View className="mt-0.5 pr-12">
          <Text size="l2" variant="muted" style={styles.description}>
            {'Dosto ke sath 4-pillar finances, \nbill splits aur len-den track karo'}
          </Text>
        </View>
        <Button
          label="Share invite"
          onPress={handleInvite}
          className="mt-2 h-9 self-start rounded-full px-4 active:opacity-70"
          labelClassName="text-sm font-medium"
          leftIcon={<Ionicons name="share-social-outline" size={16} color={colors.white} />}
          rightIcon={<Ionicons name="chevron-forward" size={15} color={colors.white} />}
        />

        <Pressable
          onPress={handleInvite}
          accessibilityRole="button"
          accessibilityLabel="Share BahiPen invite with friends"
          className="bg-card absolute top-6 right-3 h-11 w-11 items-center justify-center overflow-hidden rounded-full shadow-sm active:scale-[0.98] active:opacity-70">
          <Ionicons name="share-social-outline" size={23} color={colors.primary} />
        </Pressable>
      </LinearGradient>
    </View>
  );
});

const styles = StyleSheet.create({
  card: { minHeight: 140, padding: 14 },
  description: { lineHeight: 16 },
  illustration: { position: 'absolute', right: 16, bottom: -10, opacity: 0.90 },
});

PromoCarousel.displayName = 'PromoCarousel';
