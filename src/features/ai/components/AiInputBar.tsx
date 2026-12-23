import React, { memo, useCallback } from 'react';
import { View, TextInput, Pressable, StyleProp, ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/core/hooks/useTheme';
import { Text } from '@/components/ui/atoms/Text';
import { Button } from '@/components/ui/atoms/Button';
import { VALIDATION_LIMITS } from '@/core/constants/validation.constants';
import { cn } from '@/utils/cn';

interface AiInputBarProps {
  mode?: 'home' | 'chat';
  inputText: string;
  setInputText: (text: string) => void;
  isPending: boolean;
  messagesLength: number;
  containerStyle?: StyleProp<ViewStyle>;
  onSendPress: () => void;
  onNewChatPress: () => void;
  onVoicePress?: () => void;
  onPlusPress?: () => void;
  onFocus?: () => void;
  onSuggestionPress?: (text: string) => void;
  inputRef?: React.RefObject<TextInput | null>;
}
const PROMPTS = [
  { label: 'Monthly summary', prompt: 'Show my financial summary for this month' },
  { label: 'Total spending', prompt: 'What is my total spending this month?' },
  {
    label: 'Balance overview',
    prompt: 'Show my balance overview: who owes me money and who do I owe?',
  },
] as const;

export const AiInputBar = memo(
  ({
    mode = 'chat',
    inputText,
    setInputText,
    isPending,
    messagesLength,
    containerStyle,
    onSendPress,
    onNewChatPress,
    onVoicePress,
    onPlusPress,
    onFocus,
    onSuggestionPress,
    inputRef,
  }: AiInputBarProps) => {
    const { colors, isDark, theme } = useTheme();
    const isHome = mode === 'home';
    const isLimitReached = messagesLength >= 50;
    const hasInput = inputText.trim().length > 0;
    const isSendDisabled = !hasInput || isPending || isLimitReached;
    const muted = isDark ? colors.dark.mutedForeground : colors.mutedForeground;
    const handleSendPress = useCallback(() => {
      if (isSendDisabled) return;
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => { });
      onSendPress();
    }, [isSendDisabled, onSendPress]);
    const handlePlusPress = useCallback(() => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => { });
      (onPlusPress || onNewChatPress)();
    }, [onPlusPress, onNewChatPress]);

    return (
      <Animated.View style={containerStyle}>
        <View
          className={cn(
            'bg-card border-border/70 overflow-hidden border',
            isHome ? 'rounded-2xl p-4 pt-2' : 'rounded-2xl px-3 py-1'
          )}
          style={{ borderRadius: theme.radius['2xl'], overflow: 'hidden' }}>
          <View className="flex-row items-center gap-3">
            {isHome ? (
              <Ionicons name="sparkles" size={25} color={colors.primary} />
            ) : (
              <Pressable
                onPress={handlePlusPress}
                accessibilityRole="button"
                accessibilityLabel="Select a group or friend"
                className="h-9 w-9 items-center justify-center overflow-hidden rounded-full active:scale-[0.98] active:opacity-70"
                style={{ borderRadius: theme.radius.full, overflow: 'hidden' }}>
                <Ionicons name="sparkles" size={22} color={colors.primary} />
              </Pressable>
            )}
            <TextInput
              ref={inputRef}
              accessibilityLabel="Message BahiPen AI"
              placeholder={
                isLimitReached
                  ? 'Start a new chat to continue'
                  : isHome
                    ? 'Ask BahiAI anything...'
                    : 'Ask anything...'
              }
              value={inputText}
              onChangeText={setInputText}
              multiline
              maxLength={VALIDATION_LIMITS.AI_MAX_PROMPT_LENGTH}
              className="text-foreground max-h-28 min-h-12 flex-1 py-2 font-sans text-base leading-6"
              placeholderTextColor={muted}
              editable={!isLimitReached}
              selectionColor={colors.primary}
              onFocus={onFocus}
            />
            {isHome || hasInput || isPending ? (
              <Pressable
                onPress={handleSendPress}
                disabled={isSendDisabled}
                accessibilityRole="button"
                accessibilityLabel="Send message"
                accessibilityState={{ disabled: isSendDisabled, busy: isPending }}
                className={cn(
                  'bg-primary h-10 w-10 items-center justify-center overflow-hidden rounded-full active:scale-[0.98] active:opacity-70',
                  isSendDisabled && 'opacity-40'
                )}
                style={{ borderRadius: theme.radius.full, overflow: 'hidden' }}>
                <Ionicons name="arrow-up" size={25} color={colors.white} />
              </Pressable>
            ) : (
              <Pressable
                onPress={onVoicePress}
                disabled={!onVoicePress}
                accessibilityRole="button"
                accessibilityLabel="Voice input"
                className="h-10 w-10 items-center justify-center overflow-hidden rounded-full active:opacity-70"
                style={{ borderRadius: theme.radius.full, overflow: 'hidden' }}>
                <Ionicons name="mic-outline" size={20} color={muted} />
              </Pressable>
            )}
          </View>
          {isHome && onSuggestionPress && (
            <View className="mt-3 flex-row flex-wrap gap-2">
              {PROMPTS.map((item) => (
                <Pressable
                  key={item.label}
                  onPress={() => onSuggestionPress(item.prompt)}
                  disabled={isPending}
                  accessibilityRole="button"
                  className="bg-primary/5 overflow-hidden rounded-full px-3 py-2 active:scale-[0.98] active:opacity-70"
                  style={{ borderRadius: theme.radius.full, overflow: 'hidden' }}>
                  <Text size="l1" className="font-medium">
                    {item.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
          {isLimitReached && (
            <Button
              label="Start new chat"
              variant="ghost"
              onPress={onNewChatPress}
              className="mt-2"
            />
          )}
        </View>
        <View className="mt-1.5 flex-row items-start justify-center gap-1 px-3">
          <Ionicons name="sparkles-outline" size={11} color={muted} />
          <Text
            size="l3"
            variant="muted"
            className="text-[10px] text-start text-muted-foreground/80">
            BahiAI is in Beta. Data accuracy may vary, please verify important figures.
          </Text>
        </View>
      </Animated.View>
    );
  }
);
