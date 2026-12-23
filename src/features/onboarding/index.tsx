import React from 'react';
import { View, FlatList } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';

import { useTheme } from '@/core/hooks/useTheme';
import { Text } from '@/components/ui/atoms/Text';
import { Button } from '@/components/ui/atoms/Button';
import { APP_CONSTANTS } from '@/core/constants/app.constants';

import { useOnboarding } from './hooks/useOnboarding';
import { OnboardingSlide } from './components/OnboardingSlide';
import { PaginationDots } from './components/PaginationDots';

// Brand mark and onboarding illustrations
import LogoSVG from '@/assets/logo/logo.svg';
import groupExpensesImage from '@/assets/images/onboarding/group-expenses.webp';
import sharedGoalsImage from '@/assets/images/onboarding/shared-goals.webp';
import spendingInsightsImage from '@/assets/images/onboarding/spending-insights.webp';

const SLIDES = [
  {
    id: '1',
    title: 'Pocket Bahi-Khata\nFor Everyday Money',
    description:
      'Keep income, expenses, investments, and loans together—so your money stays clear, organised, and in your control.',
    image: spendingInsightsImage,
  },
  {
    id: '2',
    title: 'Every Rupee,\nClearly Accounted For',
    description:
      'Record daily transactions, stay on top of spending, and build better money habits—without the paperwork.',
    image: sharedGoalsImage,
  },
  {
    id: '3',
    title: 'Plan Today,\nGrow Tomorrow',
    description:
      'See your complete financial picture, make informed decisions, and move confidently toward your goals.',
    image: groupExpensesImage,
  },
];

export const OnboardingScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { isDark, colors } = useTheme();

  const { flatListRef, currentIndex, handleScroll, handleLogin, handleRegister, width } =
    useOnboarding();

  // Dynamic light/dark gradients for background depth
  const gradientColors = isDark
    ? ['rgba(0, 175, 102, 0.05)', '#181A20', '#181A20']
    : ['rgba(0, 175, 102, 0.08)', '#FFFFFF', '#FFFFFF'];

  return (
    <View className="bg-background flex-1">
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {/* Decorative gradient overlay */}
      <LinearGradient
        colors={gradientColors as [string, string, ...string[]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 0.5 }}
        className="absolute inset-0"
      />

      <View
        className="flex-1"
        style={{
          paddingTop: Math.max(insets.top, 16),
          paddingBottom: Math.max(insets.bottom, 24),
        }}>
        {/* Top Header/Logo aligned to the left (no Skip button) */}
        <View className="flex-row items-center justify-start space-x-2.5 px-6 pb-4">
          <View className="bg-card border-primary/20 h-10 w-10 items-center justify-center overflow-hidden rounded-lg border">
            <LogoSVG width={26} height={26} fill={colors.primary} />
          </View>
          <Text variant="default" size="s1" className="ml-2.5 font-black tracking-wider">
            {APP_CONSTANTS.APP_NAME}
          </Text>
        </View>

        {/* Carousel Slider */}
        <View className="flex-1">
          <FlatList
            ref={flatListRef}
            data={SLIDES}
            keyExtractor={(item) => item.id}
            horizontal
            showsHorizontalScrollIndicator={false}
            pagingEnabled
            bounces={false}
            onScroll={handleScroll}
            scrollEventThrottle={16}
            decelerationRate="fast"
            snapToInterval={width}
            snapToAlignment="center"
            disableIntervalMomentum
            getItemLayout={(_, index) => ({
              length: width,
              offset: width * index,
              index,
            })}
            initialNumToRender={1}
            maxToRenderPerBatch={1}
            windowSize={2}
            removeClippedSubviews
            renderItem={({ item }) => (
              <OnboardingSlide
                title={item.title}
                description={item.description}
                image={item.image}
              />
            )}
          />
        </View>

        {/* Footer controls (Pagination dots & Dual CTA action buttons) */}
        <View className="w-full px-8 pt-2 pb-6">
          {/* Pagination Dots */}
          <View className="mb-8">
            <PaginationDots slidesCount={SLIDES.length} currentIndex={currentIndex} />
          </View>

          {/* Primary Action Button: Get Started */}
          <Button
            variant="primary"
            label="Create an Account"
            onPress={handleRegister}
            className="mb-4 w-full"
          />

          {/* Secondary Action Button: Create an Account */}
          <Button
            variant="outline"
            label="Get Started"
            onPress={handleLogin}
            className="border-border bg-card w-full"
          />
        </View>
      </View>
    </View>
  );
};
