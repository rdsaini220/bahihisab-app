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
    title: 'Scan & Bill\nIn Under 3 Seconds',
    description:
      'Use your phone camera to scan barcodes, add loose items fast, and generate GST-ready bills even offline.',
    image: spendingInsightsImage,
  },
  {
    id: '2',
    title: 'Smart Stock Alerts\nZero Expiry Loss',
    description:
      'Track low stock, expiring batches, and damaged goods in real time—plus scan supplier bills with AI OCR.',
    image: sharedGoalsImage,
  },
  {
    id: '3',
    title: 'Instant UPI QR &\nSmart Invoice QR',
    description:
      'Accept GPay, PhonePe, or Paytm with dynamic UPI QR and share verified digital bills on WhatsApp.',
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

          {/* Primary Action Button: Get Started with Mobile OTP */}
          <Button
            variant="primary"
            label="Start with Mobile OTP"
            onPress={handleLogin}
            className="mb-3 w-full"
          />
        </View>
      </View>
    </View>
  );
};
