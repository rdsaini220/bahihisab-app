import React from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import LogoSVG from '@/assets/logo/logo.svg';
import slideBilling from '@/assets/images/onboarding/slide_billing.jpg';
import slideKhata from '@/assets/images/onboarding/slide_khata.jpg';
import slideQr from '@/assets/images/onboarding/slide_qr.jpg';
import { Text } from '@/components/ui/atoms/Text';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { ScreenFooter } from '@/components/ui/templates/ScreenFooter';
import { BRAND_CONFIG } from '@/core/config/brand';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import { OnboardingSlide, type OnboardingSlideData } from './components/OnboardingSlide';
import { PaginationDots } from './components/PaginationDots';
import { useOnboarding } from './hooks/useOnboarding';

const SLIDES: OnboardingSlideData[] = [
  {
    id: '1',
    eyebrow: 'Fast Billing',
    title: 'Scan & Bill in Seconds',
    description:
      'Scan barcodes, add loose items & print Cash Memos instantly — even offline.',
    image: slideBilling,
  },
  {
    id: '2',
    eyebrow: 'Smart Khata',
    title: 'Udhar & Galla Sorted',
    description:
      'Track Lena–Dena balances, match your cash box & send WhatsApp reminders.',
    image: slideKhata,
  },
  {
    id: '3',
    eyebrow: 'UPI & Bill Share',
    title: 'Accept UPI & Share Bills',
    description:
      'Collect instant UPI payments & share crisp PNG receipts right on WhatsApp.',
    image: slideQr,
  },
];

export const OnboardingScreen: React.FC = () => {
  const { colors } = useTheme();
  const { headerTopPadding } = useSafeAreaPadding();
  const { flatListRef, currentIndex, handleScroll, handleNext, handleLogin, width } = useOnboarding();
  const isLast = currentIndex === SLIDES.length - 1;

  return (
    <ScreenContainer includeSafeArea={false}>
      {/* Minimal Top Bar */}
      <View style={{ paddingTop: headerTopPadding }} className="w-full pb-1">
        <AppContainer maxWidth={520} className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <View className="h-9 w-9 items-center justify-center rounded-xl border border-border/60 bg-white p-1">
              <LogoSVG width={24} height={24} />
            </View>
            <Text size="s1" className="font-bold tracking-tight text-foreground">
              {BRAND_CONFIG.namePrefix}
              <Text size="s1" className="font-bold tracking-tight text-primary">
                {BRAND_CONFIG.nameAccent}
              </Text>
            </Text>
          </View>

          {!isLast ? (
            <Pressable
              onPress={handleLogin}
              hitSlop={8}
              className="rounded-full px-3.5 py-1.5 active:opacity-70">
              <Text size="p2" variant="muted" className="font-semibold">
                Skip
              </Text>
            </Pressable>
          ) : (
            <View className="w-12" />
          )}
        </AppContainer>
      </View>

      {/* Airy Full-Width Illustration Carousel */}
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
          renderItem={({ item }) => <OnboardingSlide slide={item} width={width} />}
        />
      </View>

      {/* Clean Editorial Footer */}
      <ScreenFooter variant="background" withBorder={false}>
        <AppContainer maxWidth={480} className="gap-5 px-0">
          <PaginationDots slidesCount={SLIDES.length} currentIndex={currentIndex} />

          <Pressable
            onPress={() => handleNext(SLIDES.length)}
            className={`min-h-14 flex-row items-center justify-center gap-2 rounded-full px-6 active:opacity-85 ${
              isLast ? 'bg-highlight' : 'bg-secondary'
            }`}>
            <Text
              size="p1"
              className={`font-bold ${isLast ? 'text-highlight-foreground' : 'text-white'}`}>
              {isLast ? 'Start with Mobile OTP' : 'Continue'}
            </Text>
            <Ionicons
              name="arrow-forward"
              size={18}
              color={isLast ? colors.highlightForeground : colors.highlight}
            />
          </Pressable>

          <View className="flex-row items-center justify-center gap-1.5">
            <Ionicons name="shield-checkmark-outline" size={13} color={colors.primary} />
            <Text size="c1" variant="muted" className="font-medium">
              Free to Start • Works Offline • Made for India
            </Text>
          </View>
        </AppContainer>
      </ScreenFooter>
    </ScreenContainer>
  );
};
