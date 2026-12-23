import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/components/ui/atoms/Text';
import { AppPressable } from '@/components/ui/atoms/AppPressable';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { EmptyState } from '@/components/feedback/EmptyState';
import { useTheme } from '@/core/hooks/useTheme';
import { TransactionListItemSkeleton } from './TransactionListItemSkeleton';

export const TransactionLoadingState = () => (
  <View className="bg-card flex-1 pt-1">
    <View className="bg-muted/75 border-border/50 border-y px-4 py-2">
      <Text size="c1" variant="muted" className="font-bold tracking-widest uppercase">
        Recent History
      </Text>
    </View>
    {[1, 2, 3, 4, 5].map((i) => (
      <TransactionListItemSkeleton key={i} />
    ))}
  </View>
);

interface TransactionEmptyStateProps {
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const TransactionEmptyState = ({
  description,
  actionLabel,
  onAction,
}: TransactionEmptyStateProps) => (
  <AppContainer className="pt-8">
    <EmptyState
      title="No Transactions Yet"
      description={description}
      actionLabel={actionLabel}
      onAction={onAction}
      icon="wallet-outline"
    />
  </AppContainer>
);

interface TransactionErrorStateProps {
  message?: string;
  onRetry: () => void;
}

export const TransactionErrorState = ({ message, onRetry }: TransactionErrorStateProps) => (
  <AppContainer className="pt-8">
    <EmptyState
      type="error"
      title="Failed to Load Transactions"
      description={message || 'Please check your connection and try again.'}
      actionLabel="Try Again"
      onAction={onRetry}
      icon="alert-circle-outline"
    />
  </AppContainer>
);

interface FeedPaginationHeaderProps {
  isFetching: boolean;
  hasMore: boolean;
  onLoadMore: () => void;
  label?: string;
  isError?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
}

export const FeedPaginationHeader = ({
  isFetching,
  hasMore,
  onLoadMore,
  label = 'Load older transactions',
  isError = false,
  icon = 'time-outline',
}: FeedPaginationHeaderProps) => {
  const { colors } = useTheme();
  if (!isFetching && !hasMore && !isError) return null;

  if (isFetching) {
    return (
      <View className="items-center justify-center py-3">
        <ActivityIndicator size="small" color={colors.primary} />
      </View>
    );
  }

  const resolvedLabel = isError ? 'Tap to retry' : label;
  const resolvedIcon = isError ? 'refresh-outline' : icon;

  return (
    <View className="items-center justify-center py-2.5">
      <AppPressable
        onPress={onLoadMore}
        haptic="selection"
        accessibilityRole="button"
        accessibilityLabel={resolvedLabel}
        className="border-border/60 bg-muted/60 flex-row items-center rounded-full border px-3.5 py-1.5">
        <Ionicons name={resolvedIcon} size={13} color={colors.primary} style={{ marginRight: 5 }} />
        <Text size="c1" variant="primary" className="font-semibold">
          {resolvedLabel}
        </Text>
      </AppPressable>
    </View>
  );
};

interface TransactionHeaderStateProps {
  title: string;
  onActionPress?: () => void;
}

export const TransactionHeaderState = ({ title, onActionPress }: TransactionHeaderStateProps) => {
  const { colors, isDark } = useTheme();
  const mutedHex = isDark ? colors.dark.mutedForeground : colors.mutedForeground;

  return (
    <View className="bg-muted/75 border-border/50 flex-row items-center justify-between border-y px-4 py-2">
      <Text size="c1" variant="muted" className="font-bold tracking-widest uppercase">
        {title}
      </Text>
      {onActionPress && (
        <AppPressable onPress={onActionPress} haptic="selection" className="flex-row items-center">
          <Text size="c1" variant="muted" className="font-semibold">
            Insights
          </Text>
          <Ionicons name="chevron-forward" size={13} color={mutedHex} style={{ marginLeft: 2 }} />
        </AppPressable>
      )}
    </View>
  );
};
