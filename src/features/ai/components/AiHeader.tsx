import React, { memo } from 'react';
import { View, Pressable, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/components/ui/atoms/Text';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { useTheme } from '@/core/hooks/useTheme';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { cn } from '@/utils/cn';

interface AiHeaderProps {
  selectedContext: { id: string; name?: string; type?: string } | null;
  userAvatarUrl?: string;
  userName?: string;
  isChatMode?: boolean;
  onBackPress?: () => void;
  onMenuPress: () => void;
  onSelectContextPress: () => void;
  onClearContext: () => void;
  onAvatarPress: () => void;
  disableContextSelection?: boolean;
}
export const AiHeader = memo(
  ({
    selectedContext,
    userAvatarUrl,
    userName,
    isChatMode = false,
    onBackPress,
    onMenuPress,
    onSelectContextPress,
    onClearContext,
    onAvatarPress,
    disableContextSelection,
  }: AiHeaderProps) => {
    const { colors, isDark, theme } = useTheme();
    const { headerStyle } = useSafeAreaPadding();
    const foreground = isDark ? colors.dark.foreground : colors.foreground;
    const muted = isDark ? colors.dark.mutedForeground : colors.mutedForeground;
    return (
      <View
        style={headerStyle}
        className={cn('bg-background z-10', isChatMode && 'border-border/40 border-b')}>
        <AppContainer className="flex-row items-center justify-between gap-3 pb-2">
          {isChatMode ? (
            <Pressable
              onPress={onBackPress}
              accessibilityRole="button"
              accessibilityLabel="Back to AI home"
              hitSlop={8}
              className={cn(
                'mr-2 h-10 w-10 items-center justify-center rounded-2xl border overflow-hidden',
                'bg-muted/70 active:bg-muted active:scale-[0.96]',
                isDark ? 'border-border/50' : 'border-border/70'
              )}
              style={{ borderRadius: 16 }}>
              <Ionicons
                name="chevron-back"
                size={20}
                color={foreground}
              />
            </Pressable>
          ) : (
            <Pressable
              onPress={onMenuPress}
              accessibilityRole="button"
              accessibilityLabel="Open chat history"
              hitSlop={8}
              className={cn(
                'h-10 w-10 items-center justify-center rounded-2xl border overflow-hidden',
                'bg-muted/70 active:bg-muted active:scale-[0.96]',
                isDark ? 'border-border/50' : 'border-border/70'
              )}
              style={{ borderRadius: 16 }}>
              <Ionicons
                name="menu-outline"
                size={22}
                color={foreground}
              />
            </Pressable>
          )}
          {isChatMode ? (
            <View className="flex-1 flex-row items-center justify-between mr-2">
              <Pressable
                onPress={onSelectContextPress}
                disabled={disableContextSelection}
                accessibilityRole="button"
                accessibilityLabel={`Change context: ${selectedContext?.name ? `Selected: ${selectedContext.name}` : 'Personal'}`}
                className="flex-1 justify-center active:opacity-70">
                <View className="flex-row items-center gap-1.5">
                  <Text size="p1" className="font-bold leading-tight">
                    Bahi AI
                  </Text>
                  <View className="bg-primary/10 border border-primary/25 rounded-full px-2 py-0.5">
                    <Text className="text-[10px] font-bold text-primary tracking-wider uppercase">
                      Beta
                    </Text>
                  </View>
                </View>
                <View className="flex-row items-center gap-1 mt-0.5">
                  {selectedContext?.name ? (
                    <>
                      <View className="h-1.5 w-1.5 rounded-full bg-primary" />
                      <Text
                        size="l2"
                        numberOfLines={1}
                        className="font-semibold text-primary flex-1">
                        Selected: {selectedContext.name}
                      </Text>
                    </>
                  ) : (
                    <Text size="l1" variant="muted" numberOfLines={1}>
                      Your finance assistant
                    </Text>
                  )}
                </View>
              </Pressable>
              {selectedContext && (
                <Pressable
                  onPress={onClearContext}
                  disabled={disableContextSelection}
                  accessibilityRole="button"
                  accessibilityLabel="Clear selected context"
                  hitSlop={8}
                  className="bg-muted h-7 w-7 items-center justify-center overflow-hidden rounded-full active:opacity-70 ml-1.5"
                  style={{ borderRadius: theme.radius.full, overflow: 'hidden' }}>
                  <Ionicons name="close" size={15} color={muted} />
                </Pressable>
              )}
            </View>
          ) : (
            <View className="max-w-[70%] flex-row items-center gap-1">
              <Pressable
                onPress={onSelectContextPress}
                disabled={disableContextSelection}
                accessibilityRole="button"
                accessibilityLabel={`Change context: ${selectedContext?.name ? `${selectedContext.name}` : 'Personal'}`}
                className={cn(
                  'bg-card border-border/60 min-h-11 shrink flex-row items-center gap-2 overflow-hidden rounded-full border px-4 active:scale-[0.98] active:opacity-70',
                  disableContextSelection && 'opacity-50',
                  selectedContext?.name && 'bg-primary/10'
                )}
                style={{ borderRadius: theme.radius.full, overflow: 'hidden' }}>
                <Ionicons name="people-outline" size={21} color={foreground} />
                <Text size="p2" className="shrink font-medium" numberOfLines={1}>
                  {selectedContext?.name ? `${selectedContext.name}` : 'Personal'}
                </Text>
                <Ionicons name="chevron-down" size={17} color={muted} />
              </Pressable>
              {selectedContext && (
                <Pressable
                  onPress={onClearContext}
                  disabled={disableContextSelection}
                  accessibilityRole="button"
                  accessibilityLabel="Clear selected context"
                  hitSlop={6}
                  className="bg-muted h-7 w-7 items-center justify-center overflow-hidden rounded-full active:opacity-70"
                  style={{ borderRadius: theme.radius.full, overflow: 'hidden' }}>
                  <Ionicons name="close" size={15} color={muted} />
                </Pressable>
              )}
            </View>
          )}
          <Pressable
            onPress={onAvatarPress}
            accessibilityRole="button"
            accessibilityLabel={`Open ${userName || 'your'} profile`}
            className="bg-card border-border/60 h-11 w-11 items-center justify-center overflow-hidden rounded-full border active:scale-[0.98] active:opacity-70"
            style={{ borderRadius: theme.radius.full, overflow: 'hidden' }}>
            <Image
              source={userAvatarUrl ? { uri: userAvatarUrl } : require('@/assets/logo/logo.png')}
              className="h-9 w-9 rounded-full"
              resizeMode={userAvatarUrl ? 'cover' : 'contain'}
            />
          </Pressable>
        </AppContainer>
      </View>
    );
  }
);
