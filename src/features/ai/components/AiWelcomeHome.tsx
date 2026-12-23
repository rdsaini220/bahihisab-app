import React, { memo } from 'react';
import { View, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LandscapeBackground } from '@/components/ui/atoms/LandscapeBackground';
import { Text } from '@/components/ui/atoms/Text';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScrollContainer } from '@/components/ui/templates/ScrollContainer';
import { useTheme } from '@/core/hooks/useTheme';

interface AiWelcomeHomeProps {
  userName?: string;
  onPreFillInput: (text: string) => void;
  composer: React.ReactNode;
}

type Accent = 'income' | 'investment' | 'loan' | 'group' | 'expense';
interface Suggestion {
  title: string;
  prompt: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  accent: Accent;
}

const QUERIES: readonly Suggestion[] = [
  {
    title: 'Show my financial summary this month',
    prompt: 'Show my financial summary for this month',
    icon: 'stats-chart-outline',
    accent: 'income',
  },
  {
    title: 'What is my total spending?',
    prompt: 'What is my total spending this month?',
    icon: 'trending-up',
    accent: 'investment',
  },
  {
    title: 'Create a new group for shared expenses',
    prompt: 'Create a new group for shared expenses',
    icon: 'people-outline',
    accent: 'loan',
  },
  {
    title: 'Who owes me money and who do I owe?',
    prompt: 'Who owes me money and who do I owe?',
    icon: 'wallet-outline',
    accent: 'expense',
  },
  {
    title: 'Give me budget suggestions',
    prompt: 'Suggest a monthly budget to save money',
    icon: 'bulb-outline',
    accent: 'group',
  },
  {
    title: 'How can BahiPen help me?',
    prompt: 'How do I use BahiPen and how does it help manage my personal finances?',
    icon: 'help-circle-outline',
    accent: 'income',
  },
];

export const AiWelcomeHome = memo(({ userName, onPreFillInput, composer }: AiWelcomeHomeProps) => {
  const { colors, isDark, theme } = useTheme();
  const firstName = userName?.trim().split(/\s+/)[0] || 'Friend';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const muted = isDark ? colors.dark.mutedForeground : colors.mutedForeground;

  return (
    <ScrollContainer hasTabNavigation horizontalPadding={0} keyboardShouldPersistTaps="handled">
      <View className="relative overflow-hidden pt-6">
        <LandscapeBackground />
        <AppContainer className="mb-6">
          <View className="mb-1.5 flex-row items-center gap-2">
            <Text size="l3" variant="muted" className="font-semibold tracking-[2px] uppercase">
              {greeting}
            </Text>
            <View className="bg-primary/10 border border-primary/25 rounded-full px-2 py-0.5">
              <Text className="text-[10px] font-bold text-primary tracking-wider uppercase">
                Beta
              </Text>
            </View>
          </View>
          <Text size="h2" className="font-bold tracking-tight">
            Hi {firstName},
          </Text>
          <Text size="p1" variant="muted" className="mt-1 max-w-[300px] leading-6">
            How can I help with your finances today?
          </Text>
        </AppContainer>
        <AppContainer>{composer}</AppContainer>
      </View>
      <AppContainer>
        <View className="mt-7 mb-4">
          <Text size="s2" className="font-bold tracking-tight">
            Popular Queries
          </Text>
        </View>
        <View className="gap-2.5">
          {QUERIES.map((query) => (
            <Pressable
              key={query.title}
              accessibilityRole="button"
              onPress={() => onPreFillInput(query.prompt)}
              className="bg-card border-border/70 min-h-[44px] flex-row items-center gap-3 overflow-hidden rounded-2xl border px-2 py-2 active:scale-[0.98] active:opacity-70"
              style={{ borderRadius: theme.radius['3xl'], overflow: 'hidden' }}>
              <View
                className="h-10 w-10 items-center justify-center overflow-hidden rounded-full"
                style={{
                  backgroundColor: colors.finance[`${query.accent}Soft`],
                  borderRadius: theme.radius.full,
                  overflow: 'hidden',
                }}>
                <Ionicons name={query.icon} size={23} color={colors.finance[query.accent]} />
              </View>
              <Text size="l1" className="flex-1 font-medium">
                {query.title}
              </Text>
              <Ionicons name="chevron-forward" size={18} color={muted} />
            </Pressable>
          ))}
        </View>
      </AppContainer>
    </ScrollContainer>
  );
});
