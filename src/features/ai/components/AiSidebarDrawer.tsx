import React, { memo, useCallback } from 'react';
import { View, FlatList, Pressable, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppSideSheet } from '@/components/primitives/drawer/AppSideSheet';
import { Text } from '@/components/ui/atoms/Text';
import { AiSidebarSkeleton } from './AiSidebarSkeleton';
import { useTheme } from '@/core/hooks/useTheme';
import { useAuthStore } from '@/core/store/auth.store';
import { cn } from '@/utils/cn';

interface SessionItemData {
  id: string;
  title: string;
  session_id?: string;
  updated_at?: string;
  created_at?: string;
  context_id?: string;
  context_type?: string;
}

interface AiSidebarDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  allSessions: SessionItemData[];
  currentSessionId: string | null;
  loading?: boolean;
  onNewChat: () => void;
  onSelectSession: (id: string) => void;
  onEndReached?: () => void;
}

const formatSessionDate = (dateStr?: string): string => {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '';
    const now = new Date();
    const isToday =
      d.getDate() === now.getDate() &&
      d.getMonth() === now.getMonth() &&
      d.getFullYear() === now.getFullYear();

    if (isToday) {
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }

    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const isYesterday =
      d.getDate() === yesterday.getDate() &&
      d.getMonth() === yesterday.getMonth() &&
      d.getFullYear() === yesterday.getFullYear();

    if (isYesterday) {
      return 'Yesterday';
    }

    const diffDays = Math.floor((now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays < 7 && diffDays > 0) {
      return `${diffDays}d ago`;
    }

    return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  } catch {
    return '';
  }
};

const SessionRow = memo(
  ({
    item,
    isActive,
    onPress,
  }: {
    item: SessionItemData;
    isActive: boolean;
    onPress: () => void;
  }) => {
    const { colors, isDark } = useTheme();
    const dateFormatted = formatSessionDate(item.updated_at || item.created_at);

    return (
      <Pressable
        onPress={onPress}
        hitSlop={4}
        style={{ borderRadius: 12, overflow: 'hidden' }}
        className={cn(
          'mb-1.5 flex-row items-center justify-between rounded-xl border px-3 py-3 active:scale-[0.99]',
          isActive
            ? 'bg-primary/10 border-primary/25'
            : 'bg-card border-border/40 active:bg-muted active:border-border/80'
        )}>
        <View className="flex-1 flex-row items-center gap-2.5 pr-2">
          {/* Chat Bubble Icon Container */}
          <View
            className={cn(
              'h-7 w-7 shrink-0 items-center justify-center rounded-lg',
              isActive ? 'bg-primary/20' : 'bg-muted'
            )}
            style={{ borderRadius: 8, overflow: 'hidden' }}>
            <Ionicons
              name={isActive ? 'chatbubble-ellipses' : 'chatbubble-outline'}
              size={14}
              color={isActive ? colors.primary : isDark ? colors.gray[400] : colors.gray[500]}
            />
          </View>

          {/* Title and Timestamp */}
          <View className="flex-1">
            <Text
              numberOfLines={1}
              className={cn(
                'text-[13px] leading-tight',
                isActive ? 'text-primary font-bold' : 'text-foreground font-medium'
              )}>
              {item.title || 'Untitled Session'}
            </Text>
            {dateFormatted ? (
              <Text
                variant="muted"
                size="l2"
                className="text-muted-foreground mt-0.5 text-[10px] font-medium">
                {dateFormatted}
              </Text>
            ) : null}
          </View>
        </View>

        {/* Right Active Indicator / Chevron */}
        {isActive ? (
          <View
            className="bg-primary/20 h-5 w-5 shrink-0 items-center justify-center rounded-full"
            style={{ borderRadius: 10, overflow: 'hidden' }}>
            <Ionicons name="checkmark" size={12} color={colors.primary} />
          </View>
        ) : (
          <Ionicons
            name="chevron-forward"
            size={13}
            color={isDark ? colors.gray[600] : colors.gray[300]}
          />
        )}
      </Pressable>
    );
  }
);

export const AiSidebarDrawer = memo(
  ({
    isOpen,
    onClose,
    allSessions,
    currentSessionId,
    loading,
    onNewChat,
    onSelectSession,
    onEndReached,
  }: AiSidebarDrawerProps) => {
    const { colors, isDark } = useTheme();
    const { user } = useAuthStore();

    const handleNewChatPress = useCallback(() => {
      onNewChat();
      onClose();
    }, [onNewChat, onClose]);

    const renderItem = useCallback(
      ({ item }: { item: SessionItemData }) => {
        const sessionId = String(item.id || item.session_id || '');
        const isActive = !!sessionId && sessionId === currentSessionId;
        return (
          <SessionRow
            item={item}
            isActive={isActive}
            onPress={() => {
              onSelectSession(sessionId);
              onClose();
            }}
          />
        );
      },
      [currentSessionId, onSelectSession, onClose]
    );

    return (
      <AppSideSheet isOpen={isOpen} onClose={onClose}>
        <View className="flex-1 justify-between px-4">
          <View className="flex-1">
            {/* ── Drawer Header ─────────────────────────────────────── */}
            <View className="border-border/60 mb-3.5 flex-row items-center justify-between border-b pb-3">
              <View className="flex-row items-center gap-2.5">
                <View
                  className="bg-card border-border/60 h-8 w-8 items-center justify-center overflow-hidden rounded-xl border"
                  style={{ borderRadius: 10, backgroundColor: colors.white, overflow: 'hidden' }}>
                  <Image
                    source={require('@/assets/logo/logo.png')}
                    className="h-6 w-6"
                    resizeMode="contain"
                  />
                </View>
                <View>
                  <View className="flex-row items-center gap-1.5">
                    <Text
                      variant="default"
                      size="p1"
                      className="text-foreground text-[15px] leading-tight font-black">
                      BahiPen
                    </Text>
                    <View className="bg-primary/10 border-primary/20 rounded-md border px-1.5 py-0.5">
                      <Text className="text-primary text-[9px] font-black uppercase">AI</Text>
                    </View>
                  </View>
                  <Text
                    variant="muted"
                    size="l2"
                    className="text-muted-foreground text-[10px] leading-tight">
                    Finance Assistant
                  </Text>
                </View>
              </View>

              {/* Close icon */}
              <Pressable
                hitSlop={8}
                onPress={onClose}
                className="active:bg-muted rounded-full p-1.5"
                style={{ borderRadius: 16, overflow: 'hidden' }}>
                <Ionicons name="close" size={19} color={isDark ? colors.white : colors.gray[800]} />
              </Pressable>
            </View>

            {/* ── New Chat Action Button ────────────────────────────── */}
            <Pressable
              onPress={handleNewChatPress}
              className="bg-primary mb-3.5 flex-row items-center justify-center gap-2 rounded-xl px-4 py-2.5 active:scale-[0.98] active:opacity-90"
              style={{ borderRadius: 12, overflow: 'hidden' }}>
              <Ionicons name="add" size={18} color="#FFFFFF" />
              <Text className="text-[13px] font-bold text-white">New Conversation</Text>
            </Pressable>

            {/* ── Recent Chats Section Header ───────────────────────── */}
            <View className="mb-2 flex-row items-center justify-between px-1">
              <View className="flex-row items-center gap-1.5">
                <Ionicons
                  name="time-outline"
                  size={13}
                  color={isDark ? colors.gray[400] : colors.gray[500]}
                />
                <Text
                  variant="muted"
                  size="l2"
                  className="text-muted-foreground text-[10px] font-bold tracking-wider uppercase">
                  Recent Chats
                </Text>
              </View>
              {allSessions.length > 0 && (
                <View className="bg-muted border-border/40 rounded-full border px-2 py-0.5">
                  <Text className="text-muted-foreground text-[10px] font-bold">
                    {allSessions.length}
                  </Text>
                </View>
              )}
            </View>

            {/* ── Session List or Loading Skeleton ──────────────────── */}
            {loading && (!allSessions || allSessions.length === 0) ? (
              <AiSidebarSkeleton />
            ) : (
              <FlatList
                data={allSessions || []}
                keyExtractor={(item) => String(item.id || item.session_id || Math.random())}
                showsVerticalScrollIndicator={false}
                className="flex-1"
                contentContainerStyle={{ paddingBottom: 16 }}
                ListEmptyComponent={
                  <View className="items-center justify-center px-2 py-12">
                    <View className="bg-muted border-border/50 mb-2.5 h-12 w-12 items-center justify-center rounded-2xl border">
                      <Ionicons
                        name="chatbubbles-outline"
                        size={24}
                        color={isDark ? colors.gray[500] : colors.gray[400]}
                      />
                    </View>
                    <Text
                      variant="default"
                      size="p2"
                      className="text-foreground mb-1 text-center font-bold">
                      No Chat History
                    </Text>
                    <Text
                      variant="muted"
                      size="l2"
                      className="text-muted-foreground text-center text-[11px] leading-relaxed">
                      Your conversations with BahiPen AI will appear here.
                    </Text>
                  </View>
                }
                renderItem={renderItem}
                onEndReached={onEndReached}
                onEndReachedThreshold={0.5}
              />
            )}
          </View>

          {/* ── User Profile Footer ─────────────────────────────────── */}
          {user ? (
            <View className="border-border/60 mt-1 flex-row items-center justify-between border-t pt-2.5 pb-1">
              <View className="flex-1 flex-row items-center gap-2.5 pr-2">
                <View
                  className="bg-primary/10 border-primary/20 h-8 w-8 items-center justify-center overflow-hidden rounded-full border"
                  style={{ borderRadius: 16 }}>
                  {user.avatar?.url ? (
                    <Image
                      source={{ uri: user.avatar.url }}
                      className="h-full w-full"
                      resizeMode="cover"
                    />
                  ) : (
                    <Text className="text-primary text-xs font-bold">
                      {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                    </Text>
                  )}
                </View>
                <View className="flex-1">
                  <Text
                    numberOfLines={1}
                    className="text-foreground text-[12px] leading-tight font-bold">
                    {user.name || 'User'}
                  </Text>
                  <Text
                    numberOfLines={1}
                    className="text-muted-foreground text-[10px] leading-tight">
                    {user.phone || user.email || 'Online'}
                  </Text>
                </View>
              </View>
            </View>
          ) : null}
        </View>
      </AppSideSheet>
    );
  }
);
