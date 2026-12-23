import React, { useMemo } from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { BlurView } from 'expo-blur';
import { useRouter } from 'expo-router';
import { routes } from '@/core/navigation/routes';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import { Text } from '@/components/ui/atoms/Text';
import { Avatar } from '@/components/ui/atoms/Avatar';
import { cn } from '@/utils/cn';

interface HeaderProps {
  variant?: 'navigation' | 'dashboard';
  floating?: boolean;

  // Navigation Variant Props
  title?: string | React.ReactNode;
  subtitle?: string | React.ReactNode;
  onSubtitlePress?: () => void;
  onTitlePress?: () => void;
  onBackPress?: () => void;
  showBackButton?: boolean;
  rightActions?: React.ReactNode;
  titleNumberOfLines?: number;

  // Dashboard Variant Props
  userName?: string;
  profileImage?: string;
  onProfilePress?: () => void;
  onSearchPress?: () => void;
  onNotificationPress?: () => void;
  unreadNotifications?: boolean;

  // Common Styling
  className?: string;
}

export const Header: React.FC<HeaderProps> = React.memo(
  ({
    variant = 'navigation',
    floating = false,
    title = '',
    subtitle,
    onSubtitlePress,
    onTitlePress,
    onBackPress,
    showBackButton = true,
    rightActions,
    titleNumberOfLines,
    userName = 'User',
    profileImage,
    onProfilePress,
    onSearchPress,
    onNotificationPress,
    unreadNotifications = false,
    className = '',
  }) => {
    const router = useRouter();
    const { headerTopPadding, screenPaddingHorizontal } = useSafeAreaPadding();
    const { colors, isDark } = useTheme();

    const greeting = useMemo(() => {
      const hour = new Date().getHours();
      if (hour < 12) return 'Good Morning';
      if (hour < 18) return 'Good Afternoon';
      return 'Good Evening';
    }, []);

    const handleBack = () => {
      if (onBackPress) {
        onBackPress();
        return;
      }
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace(routes.tabs.home);
      }
    };

    const handleProfilePress = () => {
      if (onProfilePress) {
        onProfilePress();
      } else {
        router.push(routes.tabs.settings);
      }
    };

    const handleSearchPress = () => {
      if (onSearchPress) {
        onSearchPress();
      } else {
        router.push(routes.modal.search);
      }
    };

    const handleNotificationPress = () => {
      if (onNotificationPress) {
        onNotificationPress();
      } else {
        router.push(routes.products.alerts());
      }
    };

    const hasCustomBg = Boolean(className && /\bbg-/.test(className));

    return (
      <View
        style={[
          { paddingTop: headerTopPadding },
          floating
            ? {
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              zIndex: 20,
            }
            : undefined,
        ]}
        className={cn(
          'will-change-variable border-border/40 w-full overflow-hidden border-b',
          !hasCustomBg && !floating && 'bg-card',
          className
        )}>
        {floating && (
          <>
            <BlurView
              intensity={isDark ? 50 : 70}
              tint={isDark ? 'dark' : 'light'}
              style={StyleSheet.absoluteFill}
            />
            <View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFillObject,
                {
                  backgroundColor: isDark ? 'rgba(23, 23, 23, 0.70)' : 'rgba(255, 255, 255, 0.75)',
                },
              ]}
            />
          </>
        )}
        {variant === 'dashboard' ? (
          /* Dashboard Greeting Layout */
          <View
            style={{ paddingHorizontal: screenPaddingHorizontal }}
            className="w-full flex-row items-center justify-between pb-2">
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={handleProfilePress}
              className="mr-4 flex-1 flex-row items-center">
              <View className="border-primary/20 mr-3 rounded-full border-[1.5px]">
                <Avatar source={profileImage} name={userName} size="lg" />
              </View>

              <View className="flex-1 justify-center">
                <Text size="l2" variant="muted" className="tracking-wide">
                  {greeting}
                </Text>
                <Text size="p2" className="text-foreground font-bold" numberOfLines={1}>
                  {userName}
                </Text>
              </View>
            </TouchableOpacity>

            <View className="flex-row items-center space-x-3">
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={handleSearchPress}
                className="active:bg-muted bg-card border-border h-11 w-11 items-center justify-center rounded-full border">
                <Ionicons
                  name="search-outline"
                  size={20}
                  color={isDark ? colors.white : colors.black}
                />
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={handleNotificationPress}
                className="active:bg-muted bg-card border-border relative ml-2 h-11 w-11 items-center justify-center rounded-full border">
                <Ionicons
                  name="notifications-outline"
                  size={20}
                  color={isDark ? colors.white : colors.black}
                />
                {unreadNotifications && (
                  <View className="bg-error border-card absolute top-2.5 right-2.5 h-2.5 w-2.5 rounded-full border-2" />
                )}
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          /* Standard Navigation Header Layout */
          <View
            style={{ paddingHorizontal: screenPaddingHorizontal }}
            className="w-full flex-row items-center justify-between pb-2">
            <View className="flex-1 flex-row items-center">
              {showBackButton && (
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={handleBack}
                  hitSlop={8}
                  className={cn(
                    'mr-3 h-10 w-10 items-center justify-center rounded-2xl border',
                    'bg-muted/70 active:bg-muted active:scale-[0.96]',
                    isDark ? 'border-border/50' : 'border-border/70'
                  )}>
                  <Ionicons
                    name="chevron-back"
                    size={20}
                    color={isDark ? colors.white : colors.black}
                  />
                </TouchableOpacity>
              )}

              <View className="mr-3 flex-1 justify-center">
                {onTitlePress ? (
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={onTitlePress}
                    hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}>
                    {typeof title === 'string' ? (
                      <Text
                        size="s1"
                        className={cn(
                          'text-foreground font-bold tracking-tight',
                          subtitle ? 'text-[19px] leading-6' : 'text-[20px] leading-7'
                        )}
                        numberOfLines={titleNumberOfLines ?? (subtitle ? 1 : 2)}>
                        {title}
                      </Text>
                    ) : (
                      title
                    )}
                  </TouchableOpacity>
                ) : typeof title === 'string' ? (
                  <Text
                    size="s1"
                    className={cn(
                      'text-foreground font-bold tracking-tight',
                      subtitle ? 'text-[19px] leading-6' : 'text-[20px] leading-7'
                    )}
                    numberOfLines={titleNumberOfLines ?? (subtitle ? 1 : 2)}>
                    {title}
                  </Text>
                ) : (
                  title
                )}
                {subtitle ? (
                  onSubtitlePress ? (
                    <TouchableOpacity
                      activeOpacity={0.7}
                      onPress={onSubtitlePress}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      className="mt-0.5 flex-row items-center self-start active:opacity-70">
                      {typeof subtitle === 'string' ? (
                        <Text
                          size="p2"
                          variant="muted"
                          className="text-muted-foreground text-xs font-medium leading-4"
                          numberOfLines={1}>
                          {subtitle}
                        </Text>
                      ) : (
                        subtitle
                      )}
                      <Ionicons
                        name="chevron-forward"
                        size={12}
                        color={isDark ? colors.gray[400] : colors.gray[500]}
                        style={{ marginLeft: 2 }}
                      />
                    </TouchableOpacity>
                  ) : typeof subtitle === 'string' ? (
                    <Text
                      size="p2"
                      variant="muted"
                      className="mt-0.5 text-xs font-medium leading-4"
                      numberOfLines={1}>
                      {subtitle}
                    </Text>
                  ) : (
                    subtitle
                  )
                ) : null}
              </View>
            </View>

            {rightActions && <View className="ml-3 flex-row items-center">{rightActions}</View>}
          </View>
        )}
      </View>
    );
  }
);

Header.displayName = 'Header';
