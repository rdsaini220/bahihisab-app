import { isCancel } from 'axios';
import React, { useEffect, useRef, useState, useCallback, memo } from 'react';
import { Keyboard, ActivityIndicator, View, TextInput, BackHandler } from 'react-native';
import Animated, { interpolate, Extrapolation, useAnimatedStyle } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';

// Global Design Templates & Primitives
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import {
  useReanimatedKeyboardAnimation,
  KeyboardAvoidingView,
} from 'react-native-keyboard-controller';
import { FlashList, FlashListRef } from '@shopify/flash-list';
import { ScreenFooter } from '@/components/ui/templates/ScreenFooter';
import { EmptyState } from '@/components/feedback/EmptyState';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { routes } from '@/core/navigation/routes';
import { queryKeys } from '@/core/constants/queryKeys';
import { Text } from '@/components/ui/atoms/Text';
import { toast } from '@/components/primitives/toast';

// Hooks, Stores & API
import { useTheme } from '@/core/hooks/useTheme';
import { useAuthStore } from '@/core/store/auth.store';
import { useSelectionStore, SelectedItemType } from '@/core/store/selection.store';
import { useAiStore } from '../store/useAiStore';
import { useSendMessage, useGetAiSessions, useGetSessionMessages } from '../api/useAiApi';
import { AIChatMessage } from '../types';

// Child Components
import { AiMessageBubble } from '../components/AiMessageBubble';
import AiChatSkeleton from '../components/AiChatSkeleton';
import { AiSidebarDrawer } from '../components/AiSidebarDrawer';
import { AiHeader } from '../components/AiHeader';
import { AiInputBar } from '../components/AiInputBar';
import { AiWelcomeHome } from '../components/AiWelcomeHome';
import { logger } from '@/core/lib/logger';
import { aiChatPromptSchema } from '../schemas';

type SelectedContextItem =
  | SelectedItemType
  | {
      id: string;
      name?: string;
      type?: string;
      members?: unknown[];
      group_type?: string;
      [key: string]: unknown;
    };

export const AiScreen = () => {
  const router = useRouter();
  const {
    normalScrollStyle,
    screenHorizontalStyle,
    tabScrollPadding,
    footerBottomPadding,
    insets,
  } = useSafeAreaPadding();
  const { progress: keyboardProgress } = useReanimatedKeyboardAnimation();
  const composerBottomPadding = footerBottomPadding - insets.bottom;
  // Remove tab clearance gradually with the keyboard, retaining the standard footer gap.
  const composerClearanceStyle = useAnimatedStyle(() => ({
    paddingBottom: interpolate(
      keyboardProgress.value,
      [0, 1],
      [tabScrollPadding - composerBottomPadding, 0],
      Extrapolation.CLAMP
    ),
  }));
  const queryClient = useQueryClient();
  const { colors } = useTheme();

  const { user } = useAuthStore();
  const { selectedItems, setSelectedItems } = useSelectionStore();
  const { messages, currentSessionId, addMessage, setSessionId, setMessages, resetChat } =
    useAiStore();

  const [inputText, setInputText] = useState('');
  const [selectedContext, setSelectedContext] = useState<SelectedContextItem | null>(null);
  const [isChatView, setIsChatView] = useState<boolean>(messages.length > 0);

  // Drawer state
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const { mutateAsync: sendMessage, isPending } = useSendMessage();
  const flatListRef = useRef<FlashListRef<AIChatMessage>>(null);
  const inputRef = useRef<TextInput>(null);

  // Sync selectedContext from the global SelectionStore
  useEffect(() => {
    if (selectedItems && selectedItems.length > 0) {
      const item = selectedItems[0];
      setSelectedContext(item);

      if ('group_type' in item || 'members' in item) {
        useAiStore.getState().setActiveGroupId(item.id);
        useAiStore.getState().setActiveFriendId(null);
      } else {
        useAiStore.getState().setActiveFriendId(item.id || null);
        useAiStore.getState().setActiveGroupId(null);
      }
    } else {
      setSelectedContext(null);
      useAiStore.getState().setActiveGroupId(null);
      useAiStore.getState().setActiveFriendId(null);
    }
  }, [selectedItems]);

  // Fetch Session messages and past sessions
  const { data: sessionMessagesData, isLoading: loadingMessages } =
    useGetSessionMessages(currentSessionId);

  const {
    data: sessionsData,
    fetchNextPage: fetchNextSessionPage,
    hasNextPage: hasNextSessionPage,
    isLoading: loadingSessions,
  } = useGetAiSessions(50);

  const allSessions = sessionsData?.pages?.flatMap((page) => page.data || []) || [];

  // Map messages from backend when session changes
  useEffect(() => {
    if (sessionMessagesData && sessionMessagesData.pages) {
      const allItems = [...sessionMessagesData.pages].reverse().flatMap((page) => page.data || []);
      const mapped = allItems.map((msg) => ({
        ...msg,
        id: String(msg.id || msg.message_id || Math.random()),
        role: msg.role || 'assistant',
        text: msg.text || msg.message_text || msg.content || '',
        data: msg.data || msg.response_json || null,
        ui_type: msg.ui_type || 'text',
        suggestions: msg.suggestions || msg.response_json?.suggestions || [],
        createdAt: msg.createdAt || msg.created_at || new Date().toISOString(),
      }));

      setMessages(mapped);
      if (mapped.length > 0) {
        setIsChatView(true);
      }
      if (sessionMessagesData.pages.length === 1 && mapped.length > 0) {
        setTimeout(() => flatListRef.current?.scrollToEnd({ animated: false }), 100);
      }
    }
  }, [sessionMessagesData, setMessages]);

  const handleBackToWelcome = useCallback(() => {
    setIsChatView(false);
    resetChat();
    setSelectedItems([]);
    setSelectedContext(null);
    useAiStore.getState().setActiveGroupId(null);
    useAiStore.getState().setActiveFriendId(null);
  }, [resetChat, setSelectedItems]);

  const handleNewChat = useCallback(() => {
    resetChat();
    setSelectedContext(null);
    setSelectedItems([]);
    useAiStore.getState().setActiveGroupId(null);
    useAiStore.getState().setActiveFriendId(null);
    setIsChatView(false);
    setIsSidebarOpen(false);
  }, [resetChat, setSelectedItems]);

  const handleSelectSession = useCallback(
    (sessionId: string) => {
      setSelectedContext(null);
      setSelectedItems([]);
      useAiStore.getState().setActiveGroupId(null);
      useAiStore.getState().setActiveFriendId(null);

      if (currentSessionId !== sessionId) {
        setMessages([]);
        setSessionId(sessionId);
      }
      setIsChatView(true);
      setIsSidebarOpen(false);
    },
    [currentSessionId, setMessages, setSessionId, setSelectedItems]
  );

  const isSelectingContextRef = useRef(false);

  // Hardware Back Button Handling & Reset Selected Context when arriving from Home / other tabs
  useFocusEffect(
    useCallback(() => {
      if (!isSelectingContextRef.current) {
        // Arrived at AI screen from Home or tabs (not returning from the context selection modal)
        setSelectedItems([]);
        setSelectedContext(null);
        useAiStore.getState().setActiveGroupId(null);
        useAiStore.getState().setActiveFriendId(null);
      }
      isSelectingContextRef.current = false;

      const onBackPress = () => {
        if (isSidebarOpen) {
          setIsSidebarOpen(false);
          return true;
        }
        if (isChatView) {
          handleBackToWelcome();
          return true;
        }
        // When on AI welcome home screen, navigate back to main app home tab
        router.replace(routes.tabs.home);
        return true;
      };

      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
    }, [isSidebarOpen, isChatView, handleBackToWelcome, router, setSelectedItems])
  );

  const handleSelectContextPress = useCallback(() => {
    isSelectingContextRef.current = true;
    router.push(
      routes.modal.memberSelect({
        mode: 'aiContext',
        limit: 1,
        showGroups: true,
        showFriends: true,
      })
    );
  }, [router]);

  const handleClearContext = useCallback(() => {
    setSelectedItems([]);
    setSelectedContext(null);
    useAiStore.getState().setActiveGroupId(null);
    useAiStore.getState().setActiveFriendId(null);
  }, [setSelectedItems]);

  const handlePreFillInput = useCallback((text: string) => {
    setInputText(text);
    setTimeout(() => {
      inputRef.current?.focus();
    }, 150);
  }, []);

  const handleSend = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isPending) return;

      // Validate prompt with Zod schema
      const promptValidation = aiChatPromptSchema.safeParse({ message: trimmed });
      if (!promptValidation.success) {
        logger.info('Prompt validation failed:', promptValidation.error.issues[0]?.message);
        return;
      }

      // Switch to active chat screen immediately
      setIsChatView(true);

      // Optimistic User Message
      const tempUserMessage: AIChatMessage = {
        id: Date.now().toString(),
        role: 'user',
        text: trimmed,
        ui_type: null,
        data: null,
        createdAt: new Date().toISOString(),
      };

      addMessage(tempUserMessage);
      setInputText('');
      // The welcome composer unmounts when entering chat; ongoing chats keep their focus.
      if (!isChatView) Keyboard.dismiss();
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);

      try {
        let targetFriendId: string | null = null;
        if (selectedContext && 'type' in selectedContext && selectedContext.type === 'FRIEND') {
          if ('members' in selectedContext && Array.isArray(selectedContext.members)) {
            const membersList = selectedContext.members as { id?: string; user_id?: string }[];
            const friendObj = membersList.find((m) => (m.id || m.user_id) !== user?.id);
            targetFriendId = friendObj?.id || friendObj?.user_id || selectedContext.id;
          } else {
            targetFriendId = selectedContext.id;
          }
        }

        const response = await sendMessage({
          message: trimmed,
          session_id: currentSessionId,
          group_id:
            selectedContext && ('group_type' in selectedContext || 'members' in selectedContext)
              ? selectedContext.id
              : null,
          friend_user_id: targetFriendId,
        });

        if (response && response.session_id) {
          const isNewSession = !currentSessionId;
          if (isNewSession) {
            setSessionId(response.session_id);
            queryClient.invalidateQueries({ queryKey: ['ai_sessions'] });
          }

          const rawText =
            typeof response.text === 'string' && response.text
              ? response.text
              : typeof response.message_text === 'string'
                ? response.message_text
                : typeof response.message === 'string'
                  ? response.message
                  : '';
          const rawData = response.data || response.response_json || null;

          const assistantMessage: AIChatMessage = {
            id: String(response.message_id || response.id || Date.now()),
            role: 'assistant',
            text: rawText,
            ui_type: response.ui_type || (rawData ? 'SUMMARY_CARD' : 'text'),
            data: rawData,
            suggestions: response.suggestions || response.response_json?.suggestions || [],
            createdAt: response.created_at || response.createdAt || new Date().toISOString(),
          };

          addMessage(assistantMessage);

          // Invalidate message history query to pull the fully updated conversation
          queryClient.invalidateQueries({ queryKey: queryKeys.ai.messages(response.session_id) });

          setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
        }
      } catch (error: unknown) {
        if (isCancel(error)) return;
        const message = error instanceof Error ? error.message : '';
        logger.info('Failed to send AI message:', message || error);

        let errorText =
          'Oops! Something went wrong while connecting to the assistant. Please try again.';
        if (message) {
          errorText = `Assistant Error: ${message}`;
        }

        const errorMessage: AIChatMessage = {
          id: Date.now().toString(),
          role: 'assistant',
          text: errorText,
          ui_type: 'text',
          data: null,
          createdAt: new Date().toISOString(),
        };
        addMessage(errorMessage);
        setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
      }
    },
    [
      currentSessionId,
      selectedContext,
      isPending,
      isChatView,
      addMessage,
      sendMessage,
      setSessionId,
      queryClient,
      user,
    ]
  );

  const handleInputFocus = useCallback(() => {
    if (isChatView) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 150);
    }
  }, [isChatView]);

  const renderMessage = useCallback(
    ({ item }: { item: AIChatMessage }) => (
      <AiMessageBubble message={item} onSuggestionPress={handlePreFillInput} />
    ),
    [handlePreFillInput]
  );

  const messageKeyExtractor = useCallback((message: AIChatMessage) => message.id, []);
  const handleContentSizeChange = useCallback(() => {
    if (messages.length > 0) flatListRef.current?.scrollToEnd({ animated: true });
  }, [messages.length]);

  const isActuallyChatting = isChatView;

  return (
    <ScreenContainer>
      {/* ── Top Header ────────────────────────────────────────────── */}
      <AiHeader
        selectedContext={selectedContext}
        userAvatarUrl={user?.avatar?.url || undefined}
        userName={user?.name}
        isChatMode={isActuallyChatting}
        onBackPress={handleBackToWelcome}
        onMenuPress={() => setIsSidebarOpen(true)}
        onSelectContextPress={handleSelectContextPress}
        onClearContext={handleClearContext}
        onAvatarPress={() => router.push(routes.profile.main)}
        disableContextSelection={loadingMessages || isPending}
      />

      {/* ── Main Body with Native Keyboard Controller ────────────── */}
      <KeyboardAvoidingView behavior="padding" automaticOffset style={{ flex: 1 }}>
        {!isActuallyChatting ? (
          // ── SCREEN 1: Welcome / Launcher Home State ──────────────
          <AiWelcomeHome
            userName={user?.name}
            onPreFillInput={handlePreFillInput}
            composer={
              <AiInputBar
                mode="home"
                inputRef={inputRef}
                inputText={inputText}
                setInputText={setInputText}
                isPending={isPending}
                messagesLength={messages.length}
                onSendPress={() => handleSend(inputText)}
                onNewChatPress={handleNewChat}
                onSuggestionPress={handlePreFillInput}
                onFocus={handleInputFocus}
              />
            }
          />
        ) : (
          // ── SCREEN 2: Active Chat Feed ───────────────────────────
          <FlashList
            ref={flatListRef}
            data={messages}
            keyExtractor={messageKeyExtractor}
            style={{ flex: 1 }}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              ...normalScrollStyle,
              ...screenHorizontalStyle,
              paddingTop: 8,
            }}
            showsVerticalScrollIndicator={false}
            ListHeaderComponent={
              <View className="my-2 items-center gap-2">
                <View className="bg-muted border-border/50 rounded-full border px-3.5 py-1">
                  <Text
                    variant="muted"
                    size="l2"
                    className="text-muted-foreground text-[11px] font-bold">
                    Today
                  </Text>
                </View>
                {selectedContext?.name ? (
                  <View className="bg-primary/10 border-primary/20 flex-row items-center gap-1.5 rounded-full border px-3 py-1">
                    <Ionicons name="people" size={13} color={colors.primary} />
                    <Text size="l2" className="text-primary font-semibold">
                      Selected: {selectedContext.name}
                    </Text>
                  </View>
                ) : null}
              </View>
            }
            renderItem={renderMessage}
            ListEmptyComponent={
              loadingMessages ? (
                <AiChatSkeleton />
              ) : (
                <EmptyState
                  title="No messages yet"
                  description="Ask BahiPen a question to start this conversation."
                  icon="chatbubbles-outline"
                />
              )
            }
            ListFooterComponent={
              isPending ? (
                <View className="mb-2 w-full flex-row items-center gap-2.5 px-1 py-3">
                  <View
                    className="bg-primary/10 border-primary/20 h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full border"
                    style={{ borderRadius: 14 }}>
                    <Ionicons name="hardware-chip-outline" size={14} color={colors.primary} />
                  </View>
                  <View className="bg-card border-border/70 shrink flex-row items-center gap-2 rounded-xl rounded-tl-sm border px-3.5 py-2.5">
                    <ActivityIndicator size="small" color={colors.primary} />
                    <Text
                      variant="muted"
                      size="p2"
                      className="flex-1 pl-1 text-[13px] font-semibold">
                      Assistant is typing...
                    </Text>
                  </View>
                </View>
              ) : null
            }
            onContentSizeChange={handleContentSizeChange}
          />
        )}

        {isActuallyChatting && (
          <Animated.View className="bg-background" style={composerClearanceStyle}>
            <ScreenFooter withBorder={false} paddingBottomExtra={-insets.bottom}>
              <AiInputBar
                mode="chat"
                inputRef={inputRef}
                inputText={inputText}
                setInputText={setInputText}
                isPending={isPending}
                messagesLength={messages.length}
                onSendPress={() => handleSend(inputText)}
                onNewChatPress={handleNewChat}
                onVoicePress={() => toast.info('Voice input coming soon! Type your prompt below.')}
                onPlusPress={handleSelectContextPress}
                onFocus={handleInputFocus}
              />
            </ScreenFooter>
          </Animated.View>
        )}
      </KeyboardAvoidingView>

      {/* ── Sessions History Drawer (Side Sheet) ──────────────────── */}
      <AiSidebarDrawer
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        allSessions={allSessions}
        currentSessionId={currentSessionId}
        loading={loadingSessions}
        onNewChat={handleNewChat}
        onSelectSession={handleSelectSession}
        onEndReached={() => {
          if (hasNextSessionPage) fetchNextSessionPage();
        }}
      />
    </ScreenContainer>
  );
};

export default memo(AiScreen);
