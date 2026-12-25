import React from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import LogoSVG from '@/assets/logo/logo.svg';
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
    badge: 'Fast Billing',
    title: 'Scan & Bill in Seconds',
    description:
      'Use your camera to scan barcodes, add loose items, switch Retail / Wholesale prices, and print Cash Memos even offline.',
    icon: 'barcode-outline',
    accentIcon: 'flash',
    highlights: ['Offline Ready', 'Retail & Wholesale', 'Cash Memo PDF'],
  },
  {
    id: '2',
    badge: 'Smart Khata',
    title: 'Udhar, Galla & Stock Alerts',
    description:
      'Track Lena–Dena party ledgers, send WhatsApp payment reminders, match your daily cash drawer, and stop expiry loss.',
    icon: 'wallet-outline',
    accentIcon: 'trending-up',
    highlights: ['Lena–Dena Ledger', 'Galla Match', 'WhatsApp Reminders'],
  },
  {
    id: '3',
    badge: 'AI & Smart QR',
    title: 'Instant UPI & Smart Invoice QR',
    description:
      'Accept UPI payments instantly, scan supplier bills with OCR, and import Smart QR invoices straight into stock.',
    icon: 'qr-code-outline',
    accentIcon: 'shield-checkmark',
    highlights: ['Dynamic UPI QR', 'Purchase OCR', 'Auto Stock Sync'],
  },
];

export const OnboardingScreen: React.FC = () => {
  const { colors } = useTheme();
  const { headerTopPadding } = useSafeAreaPadding();
  const { flatListRef, currentIndex, handleScroll, handleLogin, width } = useOnboarding();

  return (
    <ScreenContainer includeSafeArea={false}>
      {/* Safe Top Brand Bar */}
      <View style={{ paddingTop: headerTopPadding }} className="w-full pb-2">
        <AppContainer maxWidth={520} className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-2.5">
            <View className="h-11 w-11 items-center justify-center overflow-hidden rounded-2xl border border-border bg-card p-1.5">
              <LogoSVG width={30} height={30} />
            </View>
            <Text size="s1" className="font-bold tracking-tight text-foreground">
              {BRAND_CONFIG.namePrefix}
              <Text size="s1" className="font-bold tracking-tight text-primary">
                {BRAND_CONFIG.nameAccent}
              </Text>
            </Text>
          </View>

          <Pressable
            onPress={handleLogin}
            hitSlop={8}
            className="rounded-full border border-border bg-card px-4 py-1.5 active:opacity-75">
            <Text size="c1" variant="muted" className="font-bold">
              Skip
            </Text>
          </Pressable>
        </AppContainer>
      </View>

      {/* Carousel */}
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

      {/* Safe Footer Above Android/iOS Nav Bar */}
      <ScreenFooter variant="background" withBorder={false}>
        <AppContainer maxWidth={480} className="gap-5 px-0">
          <PaginationDots slidesCount={SLIDES.length} currentIndex={currentIndex} />

          <Pressable
            onPress={handleLogin}
            className="min-h-14 flex-row items-center justify-center gap-2 rounded-2xl bg-secondary px-5 active:opacity-85">
            <Text size="p1" className="font-bold text-white">
              Start with Mobile OTP
            </Text>
            <Ionicons name="arrow-forward" size={18} color={colors.highlight} />
          </Pressable>

          <View className="flex-row items-center justify-center gap-1.5">
            <Ionicons name="shield-checkmark-outline" size={14} color={colors.primary} />
            <Text size="c1" variant="muted" className="font-medium">
              Free to Start • Works Offline • Made for Indian Shops
            </Text>
          </View>
        </AppContainer>
      </ScreenFooter>
    </ScreenContainer>
  );
};
