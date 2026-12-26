import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import LogoSVG from '@/assets/logo/logo.svg';
import slideBilling from '@/assets/images/onboarding/slide_billing.jpg';
import slideKhata from '@/assets/images/onboarding/slide_khata.jpg';
import slideQr from '@/assets/images/onboarding/slide_qr.jpg';
import { Text } from '@/components/ui/atoms/Text';
import { LanguagePickerSheet } from '@/components/ui/modals/LanguagePickerSheet';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { ScreenFooter } from '@/components/ui/templates/ScreenFooter';
import { BRAND_CONFIG } from '@/core/config/brand';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import { getLocaleOption } from '@/core/i18n';
import { useShopStore } from '@/core/store/shop.store';
import { OnboardingSlide, type OnboardingSlideData } from './components/OnboardingSlide';
import { PaginationDots } from './components/PaginationDots';
import { useOnboarding } from './hooks/useOnboarding';

export const OnboardingScreen: React.FC = () => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { headerTopPadding } = useSafeAreaPadding();
  const locale = useShopStore((s) => s.locale);
  const currentLang = getLocaleOption(locale);
  const [langOpen, setLangOpen] = useState(false);

  const { flatListRef, currentIndex, handleScroll, handleNext, handleLogin, width } = useOnboarding();

  const slides: OnboardingSlideData[] = useMemo(
    () => [
      {
        id: '1',
        eyebrow: t('onboarding.s1Eyebrow'),
        title: t('onboarding.s1Title'),
        description: t('onboarding.s1Desc'),
        image: slideBilling,
      },
      {
        id: '2',
        eyebrow: t('onboarding.s2Eyebrow'),
        title: t('onboarding.s2Title'),
        description: t('onboarding.s2Desc'),
        image: slideKhata,
      },
      {
        id: '3',
        eyebrow: t('onboarding.s3Eyebrow'),
        title: t('onboarding.s3Title'),
        description: t('onboarding.s3Desc'),
        image: slideQr,
      },
    ],
    [t]
  );

  const isLast = currentIndex === slides.length - 1;

  return (
    <ScreenContainer includeSafeArea={false}>
      {/* Minimal Top Bar with subtle Language Switcher Pill */}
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

          <View className="flex-row items-center gap-1.5">
            <Pressable
              onPress={() => setLangOpen(true)}
              hitSlop={6}
              className="flex-row items-center gap-1 rounded-full border border-primary/25 bg-emerald-soft px-3 py-1 active:opacity-75">
              <Ionicons name="language-outline" size={14} color={colors.primary} />
              <Text size="c1" variant="primary" className="font-bold">
                {currentLang.nativeLabel}
              </Text>
            </Pressable>

            {!isLast ? (
              <Pressable
                onPress={handleLogin}
                hitSlop={8}
                className="rounded-full px-2.5 py-1.5 active:opacity-70">
                <Text size="p2" variant="muted" className="font-semibold">
                  {t('onboarding.skip')}
                </Text>
              </Pressable>
            ) : null}
          </View>
        </AppContainer>
      </View>

      {/* Airy Full-Width Illustration Carousel */}
      <View className="flex-1">
        <FlatList
          ref={flatListRef}
          data={slides}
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
          <PaginationDots slidesCount={slides.length} currentIndex={currentIndex} />

          <Pressable
            onPress={() => handleNext(slides.length)}
            className={`min-h-14 flex-row items-center justify-center gap-2 rounded-full px-6 active:opacity-85 ${
              isLast ? 'bg-highlight' : 'bg-secondary'
            }`}>
            <Text
              size="p1"
              className={`font-bold ${isLast ? 'text-highlight-foreground' : 'text-white'}`}>
              {isLast ? t('onboarding.startOtp') : t('onboarding.continue')}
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
              {t('onboarding.trust')}
            </Text>
          </View>
        </AppContainer>
      </ScreenFooter>

      <LanguagePickerSheet visible={langOpen} onClose={() => setLangOpen(false)} />
    </ScreenContainer>
  );
};
