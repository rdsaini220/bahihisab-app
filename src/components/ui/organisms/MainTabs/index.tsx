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
  Image,
  ImageSourcePropType,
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
import Svg, { Path } from 'react-native-svg';
import * as Haptics from 'expo-haptics';

import { routes } from '@/core/navigation/routes';
import { useTheme } from '@/core/hooks/useTheme';
import { useUIStore } from '@/core/store/ui.store';
import { useSelectionStore } from '@/core/store/selection.store';
import { useAiStore } from '@/features/ai/store/useAiStore';
import { SAFE_AREA_CONFIG } from '@/core/constants/layout';
import { colors as themeColors } from '@/core/theme/colors';
import { DebtReminder } from '@/features/debt-reminders/types/debtReminder.types';
import { QuickCaptureSheet } from './QuickCaptureSheet';

// --- Types ---
interface TabConfig {
  name: string;
  label: string;
  iconActive?: keyof typeof Ionicons.glyphMap;
  iconInactive?: keyof typeof Ionicons.glyphMap;
  imageIcon?: ImageSourcePropType;
}

interface MainTabsProps extends BottomTabBarProps {
  onFabPress?: () => void;
}

// --- Tab Configuration (Home, Groups, [FAB], Insights, BahiAI) ---
const LEFT_TABS: TabConfig[] = [
  { name: 'home', label: 'Home', iconActive: 'home', iconInactive: 'home-outline' },
  { name: 'group-friend', label: 'Groups', iconActive: 'people', iconInactive: 'people-outline' },
];

const RIGHT_TABS: TabConfig[] = [
  {
    name: 'reports',
    label: 'Insights',
    iconActive: 'stats-chart',
    iconInactive: 'stats-chart-outline',
  },
  {
    name: 'ai',
    label: 'BahiAI',
    imageIcon: require('@/assets/images/tab-icons/bot.png'),
  },
];

// --- Cache Reader Helper (Zero-polling dot badge) ---
type CachedReminderPage = DebtReminder[] | { data?: DebtReminder[] };

function checkCachedGroupsAttention(queryClient: ReturnType<typeof useQueryClient>): boolean {
  const reminderEntries = queryClient.getQueriesData<unknown>({
    queryKey: ['debt-reminders'],
  });
  for (const [, data] of reminderEntries) {
    let items: DebtReminder[] = [];
    if (Array.isArray(data)) {
      items = data as DebtReminder[];
    } else if (data && typeof data === 'object' && 'pages' in data) {
      const pages = (data as { pages?: CachedReminderPage[] }).pages ?? [];
      items = pages.flatMap((page) =>
        Array.isArray(page) ? page : Array.isArray(page?.data) ? page.data : []
      );
    }
    if (items.some((r) => r?.status === 'PENDING' || r?.status === 'OVERDUE')) {
      return true;
    }
  }

  const importEntries = queryClient.getQueriesData<{ status?: string }>({
    queryKey: ['import-status'],
  });
  for (const [, data] of importEntries) {
    const status = data?.status?.toUpperCase();
    if (status === 'PENDING' || status === 'PROCESSING') {
      return true;
    }
  }

  return false;
}

// --- Sub-Components ---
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
        {/* Icon inside soft pill container when active */}
        <View
          style={[
            styles.iconContainer,
            {
              backgroundColor: isFocused ? tabActiveBg : 'transparent',
              borderRadius: 16,
              overflow: 'hidden',
            },
          ]}>
          {tab.imageIcon ? (
            <Image
              source={tab.imageIcon}
              style={{
                width: 22,
                height: 22,
                tintColor: isFocused ? activeColor : inactiveColor,
              }}
              resizeMode="contain"
            />
          ) : (
            <Ionicons
              name={isFocused ? tab.iconActive! : tab.iconInactive!}
              size={22}
              color={isFocused ? activeColor : inactiveColor}
            />
          )}
          {showBadgeDot && badgeColor && (
            <View style={[styles.badgeDot, { backgroundColor: badgeColor }]} />
          )}
        </View>

        {/* Tab Label */}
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

// --- SVG Curved Cradle Path Generator ---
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

// --- Main Component ---
const MainTabs = ({ state, descriptors, navigation, onFabPress }: MainTabsProps) => {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();
  const isTabBarHidden = useUIStore((s) => s.isTabBarHidden);

  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const [isQuickCaptureOpen, setIsQuickCaptureOpen] = useState(false);
  const [hasGroupsAttention, setHasGroupsAttention] = useState(() =>
    checkCachedGroupsAttention(queryClient)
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

  // Sync hide/show animation with UI store AND synchronous OS keyboard visibility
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

  // Lightweight cache observer for Groups attention dot (0 extra polling requests)
  useEffect(() => {
    let isActive = true;
    let isScheduled = false;

    const scheduleAttentionSync = () => {
      if (isScheduled) return;
      isScheduled = true;
      queueMicrotask(() => {
        isScheduled = false;
        if (!isActive) return;
        const next = checkCachedGroupsAttention(queryClient);
        setHasGroupsAttention((prev) => (prev === next ? prev : next));
      });
    };

    const unsubscribe = queryClient.getQueryCache().subscribe((event) => {
      if (event.type !== 'added' && event.type !== 'updated' && event.type !== 'removed') {
        return;
      }
      const keyRoot = event.query?.queryKey?.[0];
      if (keyRoot !== 'debt-reminders' && keyRoot !== 'import-status') return;
      scheduleAttentionSync();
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

      if (routeName === 'ai' && currentRouteName === 'home') {
        useSelectionStore.getState().setSelectedItems([]);
        useAiStore.getState().setActiveGroupId(null);
        useAiStore.getState().setActiveFriendId(null);
      }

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
      router.push(routes.transaction.add());
    }
  }, [onFabPress, router]);

  const handleFabLongPress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setIsQuickCaptureOpen(true);
  }, []);

  const handleCloseQuickCapture = useCallback(() => {
    setIsQuickCaptureOpen(false);
  }, []);

  // Type-safe check for screen-level tabBarStyle: { display: 'none' }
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
        {/* Curved Tab Bar Background with Scoop */}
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

        {/* Floating Center Action Button (+) nestled in the scooped cradle */}
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={handleFabPress}
          onLongPress={handleFabLongPress}
          delayLongPress={320}
          style={[
            styles.fabButton,
            {
              left: layoutWidth / 2 - 28,
              backgroundColor: colors.primary,
              shadowColor: colors.primary,
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Add transaction"
          accessibilityHint="Double tap to add expense, or press and hold for quick shortcuts">
          <Ionicons name="add" size={28} color={colors.primaryForeground} />
        </TouchableOpacity>

        {/* Tabs Content: Left group, Center gap, Right group */}
        <View style={[styles.tabsRow, { paddingBottom: bottomPadding }]}>
          {/* Left Tabs: Home & Groups */}
          <View style={styles.tabGroup}>
            {LEFT_TABS.map((tab) => {
              const isFocused =
                tab.name === 'group-friend'
                  ? currentRouteName === 'group-friend' ||
                    currentRouteName === 'groups' ||
                    currentRouteName === 'friends'
                  : currentRouteName === tab.name;

              return (
                <TabItem
                  key={tab.name}
                  tab={tab}
                  isFocused={isFocused}
                  onPress={() => handleTabPress(tab.name)}
                  activeColor={activeColor}
                  inactiveColor={inactiveColor}
                  tabActiveBg={tabActiveBg}
                  showBadgeDot={tab.name === 'group-friend' && hasGroupsAttention}
                  badgeColor={colors.finance.loan}
                />
              );
            })}
          </View>

          {/* Center Gap for the FAB cradle */}
          <View style={styles.centerGap} pointerEvents="none" />

          {/* Right Tabs: Insights & BahiAI */}
          <View style={styles.tabGroup}>
            {RIGHT_TABS.map((tab) => {
              const isFocused = currentRouteName === tab.name;

              return (
                <TabItem
                  key={tab.name}
                  tab={tab}
                  isFocused={isFocused}
                  onPress={() => handleTabPress(tab.name)}
                  activeColor={activeColor}
                  inactiveColor={inactiveColor}
                  tabActiveBg={tabActiveBg}
                />
              );
            })}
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
    lineHeight: 14,
    marginTop: 2,
    textAlign: 'center',
    includeFontPadding: false,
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
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 8,
  },
});

export default React.memo(MainTabs);
