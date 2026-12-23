import React from 'react';
import { Image, ImageSourcePropType, View, useWindowDimensions } from 'react-native';
import { Text } from '@/components/ui/atoms/Text';

interface OnboardingSlideProps {
  title: string;
  description: string;
  image: ImageSourcePropType;
}

export const OnboardingSlide: React.FC<OnboardingSlideProps> = React.memo(
  ({ title, description, image }) => {
    const { width } = useWindowDimensions();

    return (
      <View style={{ width }} className="flex-1 items-center justify-center px-8">
        {/* Visual illustration wrapper with soft branding color background */}
        <View className="relative mb-10 h-64 w-64 items-center justify-center overflow-hidden">
          <View className="bg-primary/5 absolute inset-4 rounded-full blur-2xl" />
          <Image
            source={image}
            resizeMode="contain"
            className="h-64 w-64"
            accessibilityLabel={title.replace('\n', ' ')}
          />
        </View>

        {/* Animated title with font weights and line heights */}
        <Text
          variant="default"
          size="h4"
          className="mb-2 px-2 text-center leading-tight font-black tracking-tight">
          {title}
        </Text>

        {/* Supporting details text */}
        <Text
          variant="muted"
          size="p2"
          className="text-muted-foreground px-4 text-center leading-relaxed">
          {description}
        </Text>
      </View>
    );
  }
);

OnboardingSlide.displayName = 'OnboardingSlide';
