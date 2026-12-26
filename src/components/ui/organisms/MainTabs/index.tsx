import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useState } from 'react';
import {
  StyleSheet,
  TouchableOpacity,
  View,
  ViewStyle,
  Keyboard,
  LayoutChangeEvent,
  Text,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import Svg, { Path } from 'react-native-svg';
import * as Haptics from 'expo-haptics';

import { routes } from '@/core/navigation/routes';
import { useTheme } from '@/core/hooks/useTheme';
import { useUIStore } from '@/core/store/ui.store';
import { posQueryKeys } from '@/core/constants/posQueryKeys';
import { SAFE_AREA_CONFIG } from '@/core/constants/layout';
import { colors as themeColors } from '@/core/theme/colors';
import { QuickCaptureSheet } from './QuickCaptureSheet';

interface TabConfig {
  name: string;
  label: string;
  iconActive: keyof typeof Ionicons.glyphMap;
  iconInactive: keyof typeof Ionicons.glyphMap;
}

interface MainTabsProps extends BottomTabBarProps {
  onFabPress?: () => void;
}

// --- BahiHisab v2 5-Slot POS Navigation: Home, Stock, [Scan FAB], Udhar, More ---
const LEFT_TABS: TabConfig[] = [
  { name: 'home', label: 'Home', iconActive: 'home', iconInactive: 'home-outline' },
  { name: 'stock', label: 'Stock', iconActive: 'cube', iconInactive: 'cube-outline' },
];

const RIGHT_TABS: TabConfig[] = [
  {
    name: 'udhar',
    label: 'Udhar',
    iconActive: 'wallet',
    iconInactive: 'wallet-outline',
  },
  {
    name: 'settings',
    label: 'More',
    iconActive: 'ellipsis-horizontal-circle',
    iconInactive: 'ellipsis-horizontal-circle-outline',
  },
];

interface CachedAlertsPayload {
  expiring?: unknown[];
  expiring_soon?: unknown[];
  out_of_stock?: unknown[];
  low_stock?: unknown[];
}

interface CachedPartiesPayload {
  summary?: {
    due_today_count?: number;
  };
}

function checkCachedUdharDueToday(queryClient: ReturnType<typeof useQueryClient>): boolean {
  const queries = queryClient.getQueriesData<CachedPartiesPayload>({
    queryKey: posQueryKeys.parties.all,
  });
  return queries.some(([, data]) => (data?.summary?.due_today_count ?? 0) > 0);
}

function checkCachedInventoryAlerts(queryClient: ReturnType<typeof useQueryClient>): boolean {
  const data = queryClient.getQueryData<CachedAlertsPayload>(posQueryKeys.inventory.alerts);
  if (!data) return false;
  const total =
    (data.expiring?.length ?? data.expiring_soon?.length ?? 0) +
    (data.out_of_stock?.length ?? 0) +
    (data.low_stock?.length ?? 0);
  return total > 0;
}

interface TabItemProps {
  tab: TabConfig;
  isFocused: boolean;
  onPress: () => void;
  activeColor: string;
  inactiveColor: string;
  tabActiveBg: string;
  showBadgeDot?: boolean;
  badgeColor?: string;
}

const TabItem = React.memo(
  ({
    tab,
    isFocused,
    onPress,
    activeColor,
    inactiveColor,
    tabActiveBg,
    showBadgeDot = false,
    badgeColor,
  }: TabItemProps) => {
    return (
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.7}
        style={styles.tabItem}
        accessibilityRole="button"
        accessibilityLabel={`${tab.label} tab`}
        accessibilityState={{ selected: isFocused }}>
        <View
          style={[
            styles.iconContainer,
            {
              backgroundColor: isFocused ? tabActiveBg : 'transparent',
            },
          ]}>
          <Ionicons
            name={isFocused ? tab.iconActive : tab.iconInactive}
            size={22}
            color={isFocused ? activeColor : inactiveColor}
          />
          {showBadgeDot && badgeColor && (
            <View style={[styles.badgeDot, { backgroundColor: badgeColor }]} />
          )}
        </View>

        <Text
          numberOfLines={1}
          ellipsizeMode="tail"
          allowFontScaling={false}
          style={[
            styles.tabLabel,
            {
              color: isFocused ? activeColor : inactiveColor,
              fontWeight: isFocused ? '700' : '500',
            },
          ]}>
          {tab.label}
        </Text>
      </TouchableOpacity>
    );
  }
);

TabItem.displayName = 'TabItem';

const getCurvedBarPath = (width: number, height: number, cradleDepth: number = 36) => {
  const cx = width / 2;
  const cradleWidth = 46;
  const cornerR = 22;

  return `
    M 0 ${height}
    L 0 ${cornerR}
    Q 0 0 ${cornerR} 0
    L ${cx - cradleWidth} 0
    C ${cx - 28} 0, ${cx - 22} ${cradleDepth}, ${cx} ${cradleDepth}
    C ${cx + 22} ${cradleDepth}, ${cx + 28} 0, ${cx + cradleWidth} 0
    L ${width - cornerR} 0
    Q ${width} 0 ${width} ${cornerR}
    L ${width} ${height}
    Z
  `;
};

const getTopStrokePath = (width: number, cradleDepth: number = 36) => {
  const cx = width / 2;
  const cradleWidth = 46;
  const cornerR = 22;

  return `
    M 0 ${cornerR}
    Q 0 0 ${cornerR} 0
    L ${cx - cradleWidth} 0
    C ${cx - 28} 0, ${cx - 22} ${cradleDepth}, ${cx} ${cradleDepth}
    C ${cx + 22} ${cradleDepth}, ${cx + 28} 0, ${cx + cradleWidth} 0
    L ${width - cornerR} 0
    Q ${width} 0 ${width} ${cornerR}
  `;
};

const MainTabs = ({ state, descriptors, navigation, onFabPress }: MainTabsProps) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();
  const isTabBarHidden = useUIStore((s) => s.isTabBarHidden);

  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const [isQuickCaptureOpen, setIsQuickCaptureOpen] = useState(false);
  const [hasStockAlerts, setHasStockAlerts] = useState(() =>
    checkCachedInventoryAlerts(queryClient)
  );
  const [hasUdharDue, setHasUdharDue] = useState(() =>
    checkCachedUdharDueToday(queryClient)
  );

  const { width: windowWidth } = useWindowDimensions();
  const [measuredLayout, setMeasuredLayout] = useState<{
    width: number;
    windowWidth: number;
  } | null>(null);
  const layoutWidth =
    measuredLayout?.windowWidth === windowWidth ? measuredLayout.width : windowWidth;
  const translateY = useSharedValue(0);

  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const width = event.nativeEvent.layout.width;
      if (width <= 0) return;
      setMeasuredLayout((current) =>
        current?.width === width && current.windowWidth === windowWidth
          ? current
          : { width, windowWidth }
      );
    },
    [windowWidth]
  );

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, () => setIsKeyboardVisible(true));
    const hideSub = Keyboard.addListener(hideEvent, () => setIsKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const shouldHideBar = isTabBarHidden || isKeyboardVisible;

  useEffect(() => {
    translateY.value = withTiming(shouldHideBar ? 200 : 0, {
      duration: 220,
      easing: Easing.out(Easing.quad),
    });
  }, [shouldHideBar, translateY]);

  useEffect(() => {
    let isActive = true;
    const unsubscribe = queryClient.getQueryCache().subscribe((event) => {
      if (event.type !== 'added' && event.type !== 'updated' && event.type !== 'removed') {
        return;
      }
      const key = event.query?.queryKey;
      if (Array.isArray(key) && key[0] === 'pos' && key[1] === 'inventory') {
        queueMicrotask(() => {
          if (!isActive) return;
          const next = checkCachedInventoryAlerts(queryClient);
          setHasStockAlerts((prev) => (prev === next ? prev : next));
        });
      }
      if (Array.isArray(key) && key[0] === 'pos' && key[1] === 'parties') {
        queueMicrotask(() => {
          if (!isActive) return;
          const next = checkCachedUdharDueToday(queryClient);
          setHasUdharDue((prev) => (prev === next ? prev : next));
        });
      }
    });
    return () => {
      isActive = false;
      unsubscribe();
    };
  }, [queryClient]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const activeColor = colors.primary;
  const inactiveColor = isDark ? colors.dark.mutedForeground : colors.mutedForeground;

  const currentRouteName = state.routes[state.index]?.name;
  const focusedRoute = state.routes[state.index];
  const { options } = descriptors[focusedRoute.key];

  const handleTabPress = useCallback(
    (routeName: string) => {
      Keyboard.dismiss();
      Haptics.selectionAsync().catch(() => {});

      const route = state.routes.find((r) => r.name === routeName);
      const isFocused = currentRouteName === routeName;

      if (route) {
        const event = navigation.emit({
          type: 'tabPress',
          target: route.key,
          canPreventDefault: true,
        });

        if (!isFocused && !event.defaultPrevented) {
          navigation.navigate({ name: routeName, merge: true, params: undefined });
        }
      } else {
        navigation.navigate({ name: routeName, merge: true, params: undefined });
      }
    },
    [navigation, state.routes, currentRouteName]
  );

  const handleFabPress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (onFabPress) {
      onFabPress();
    } else {
      router.push(routes.billing.scan);
    }
  }, [onFabPress, router]);

  const handleFabLongPress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setIsQuickCaptureOpen(true);
  }, []);

  const handleCloseQuickCapture = useCallback(() => {
    setIsQuickCaptureOpen(false);
  }, []);

  const flattenedStyle = StyleSheet.flatten(options.tabBarStyle) as ViewStyle;
  if (flattenedStyle?.display === 'none') {
    return null;
  }

  const bottomPadding = Math.max(insets.bottom, 6);
  const totalHeight = SAFE_AREA_CONFIG.TAB_BAR_BASE_HEIGHT + insets.bottom;
  const barBg = isDark ? colors.dark.card : colors.card;
  const borderColor = isDark ? colors.dark.topBorder : colors.topBorder;
  const tabActiveBg = isDark ? colors.dark.tabActiveBg : colors.tabActiveBg;

  const barPath = getCurvedBarPath(layoutWidth, totalHeight, 36);
  const topStroke = getTopStrokePath(layoutWidth, 36);

  return (
    <>
      <Animated.View
        onLayout={handleLayout}
        pointerEvents={shouldHideBar ? 'none' : 'box-none'}
        style={[
          styles.container,
          animatedStyle,
          {
            bottom: 0,
            height: totalHeight,
          },
        ]}>
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Svg
            width={layoutWidth}
            height={totalHeight}
            viewBox={`0 0 ${layoutWidth} ${totalHeight}`}
            style={StyleSheet.absoluteFill}>
            <Path d={barPath} fill={barBg} />
            <Path d={topStroke} stroke={borderColor} strokeWidth={1} fill="none" />
          </Svg>
        </View>

        {/* Center Scan FAB (Stitch v2: #07382D circle + #A3E635 scan icon + halo ring) */}
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={handleFabPress}
          onLongPress={handleFabLongPress}
          delayLongPress={320}
          style={[
            styles.fabButton,
            {
              left: layoutWidth / 2 - 28,
              backgroundColor: colors.secondary,
              borderWidth: 2,
              borderColor: barBg,
              shadowColor: colors.secondary,
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Scan and create bill"
          accessibilityHint="Double tap to scan barcode, or press and hold for quick POS actions">
          <Ionicons name="scan-outline" size={25} color={colors.highlight} />
        </TouchableOpacity>

        <View style={[styles.tabsRow, { paddingBottom: bottomPadding }]}>
          <View style={styles.tabGroup}>
            {LEFT_TABS.map((tab) => (
              <TabItem
                key={tab.name}
                tab={{ ...tab, label: t(`tabs.${tab.name}`, { defaultValue: tab.label }) }}
                isFocused={currentRouteName === tab.name}
                onPress={() => handleTabPress(tab.name)}
                activeColor={activeColor}
                inactiveColor={inactiveColor}
                tabActiveBg={tabActiveBg}
                showBadgeDot={tab.name === 'stock' && hasStockAlerts}
                badgeColor={colors.error}
              />
            ))}
          </View>

          <View style={styles.centerGap} pointerEvents="none" />

          <View style={styles.tabGroup}>
            {RIGHT_TABS.map((tab) => (
              <TabItem
                key={tab.name}
                tab={{ ...tab, label: t(`tabs.${tab.name}`, { defaultValue: tab.label }) }}
                isFocused={currentRouteName === tab.name}
                onPress={() => handleTabPress(tab.name)}
                activeColor={activeColor}
                inactiveColor={inactiveColor}
                tabActiveBg={tabActiveBg}
                showBadgeDot={tab.name === 'udhar' && hasUdharDue}
                badgeColor={colors.warning}
              />
            ))}
          </View>
        </View>
      </Animated.View>

      {isQuickCaptureOpen && (
        <QuickCaptureSheet visible={isQuickCaptureOpen} onClose={handleCloseQuickCapture} />
      )}
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    backgroundColor: 'transparent',
    overflow: 'visible',
    shadowColor: themeColors.shadow,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 10,
  },
  tabsRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    paddingHorizontal: 8,
  },
  tabGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  centerGap: {
    width: 76,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    maxWidth: 72,
    paddingVertical: 2,
  },
  iconContainer: {
    width: 46,
    height: 30,
    borderRadius: 15,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeDot: {
    position: 'absolute',
    top: 4,
    right: 9,
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  tabLabel: {
    fontSize: 11,
    lineHeight: 16,
    marginTop: 2,
    textAlign: 'center',
  },
  fabButton: {
    position: 'absolute',
    top: -14,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 8,
  },
});

export default React.memo(MainTabs);
