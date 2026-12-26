import React from 'react';
import { Image, View, type ImageSourcePropType } from 'react-native';
import { Text } from '@/components/ui/atoms/Text';
import { useTheme } from '@/core/hooks/useTheme';

export interface OnboardingSlideData {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  image: ImageSourcePropType;
}

interface OnboardingSlideProps {
  slide: OnboardingSlideData;
  width: number;
}

export const OnboardingSlide: React.FC<OnboardingSlideProps> = React.memo(({ slide, width }) => {
  const { isDark } = useTheme();
  const heroSize = Math.min(width - 48, 340);

  return (
    <View style={{ width }} className="flex-1 items-center justify-center px-6">
      <View className="w-full max-w-md items-center">
        {/* Seamless 3D studio hero — pure white blend in light mode, clean pedestal in dark */}
        <View
          style={{
            width: heroSize,
            height: heroSize,
            borderRadius: isDark ? 36 : 0,
            backgroundColor: '#FFFFFF',
            overflow: 'hidden',
          }}
          className="mb-8 items-center justify-center">
          <Image
            source={slide.image}
            style={{ width: heroSize, height: heroSize }}
            resizeMode="contain"
          />
        </View>

        <Text
          size="c1"
          variant="primary"
          className="mb-2 text-center font-bold uppercase"
          style={{ letterSpacing: 1.5 }}>
          {slide.eyebrow}
        </Text>

        <Text
          size="h2"
          className="text-center font-bold tracking-tight text-foreground"
          style={{ lineHeight: 32 }}>
          {slide.title}
        </Text>

        <Text
          size="p2"
          variant="muted"
          className="mt-2.5 max-w-xs text-center"
          style={{ lineHeight: 22 }}>
          {slide.description}
        </Text>
      </View>
    </View>
  );
});

OnboardingSlide.displayName = 'OnboardingSlide';
