import React from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/components/ui/atoms/Text';
import { useTheme } from '@/core/hooks/useTheme';

export interface OnboardingSlideData {
  id: string;
  badge: string;
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  accentIcon: keyof typeof Ionicons.glyphMap;
  highlights: string[];
}

interface OnboardingSlideProps {
  slide: OnboardingSlideData;
  width: number;
}

export const OnboardingSlide: React.FC<OnboardingSlideProps> = React.memo(({ slide, width }) => {
  const { colors } = useTheme();

  return (
    <View style={{ width }} className="flex-1 items-center justify-center px-6">
      <View className="w-full max-w-md items-center">
        {/* Hero Concept C POS Card (replaces old BahiPen personal-finance images) */}
        <View className="mb-8 w-full items-center rounded-3xl border border-border bg-card p-6">
          <View className="mb-4 rounded-full bg-emerald-soft px-3.5 py-1">
            <Text size="c1" variant="primary" className="font-bold uppercase tracking-wide">
              {slide.badge}
            </Text>
          </View>

          <View className="h-28 w-28 items-center justify-center rounded-3xl bg-secondary">
            <Ionicons name={slide.icon} size={52} color={colors.highlight} />
            <View className="absolute -bottom-2 -right-2 h-10 w-10 items-center justify-center rounded-2xl border-2 border-card bg-primary">
              <Ionicons name={slide.accentIcon} size={18} color={colors.primaryForeground} />
            </View>
          </View>

          <View className="mt-6 w-full flex-row flex-wrap justify-center gap-2">
            {slide.highlights.map((chip) => (
              <View
                key={chip}
                className="flex-row items-center gap-1 rounded-full border border-border bg-muted px-3 py-1">
                <Ionicons name="checkmark-circle" size={13} color={colors.primary} />
                <Text size="c1" className="font-semibold text-foreground">
                  {chip}
                </Text>
              </View>
            ))}
          </View>
        </View>

        <Text size="h2" className="text-center font-bold tracking-tight text-foreground">
          {slide.title}
        </Text>

        <Text size="p2" variant="muted" className="mt-2.5 px-2 text-center leading-relaxed">
          {slide.description}
        </Text>
      </View>
    </View>
  );
});

OnboardingSlide.displayName = 'OnboardingSlide';
