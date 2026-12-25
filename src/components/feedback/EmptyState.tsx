import React from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../ui/atoms/Button';
import { Text } from '../ui/atoms/Text';
import { useTheme } from '@/core/hooks/useTheme';
import { cn } from '@/utils/cn';

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
  loading?: boolean;
  disabled?: boolean;
  compact?: boolean;
  buttonVariant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  type?: 'default' | 'empty' | 'error';
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  icon = 'folder-open-outline',
  actionLabel,
  onAction,
  className = '',
  loading = false,
  disabled = false,
  compact = false,
  buttonVariant = 'secondary',
  type = 'default',
}) => {
  const { colors } = useTheme();
  const isError = type === 'error';

  return (
    <View
      className={cn(
        'w-full items-center justify-center rounded-2xl border border-dashed border-border bg-card',
        compact ? 'px-5 py-6' : 'min-h-56 px-6 py-8',
        className
      )}>
      <View
        className={cn(
          'mb-3.5 items-center justify-center rounded-2xl',
          compact ? 'h-12 w-12' : 'h-14 w-14',
          isError ? 'bg-error-soft' : 'bg-emerald-soft'
        )}>
        <Ionicons
          name={icon}
          size={compact ? 24 : 28}
          color={isError ? colors.error : colors.primary}
        />
      </View>

      <Text size={compact ? 'p2' : 'p1'} className="text-center font-bold text-foreground">
        {title}
      </Text>

      {description ? (
        <Text
          size="c1"
          variant="muted"
          className="mt-1.5 max-w-72 text-center leading-5">
          {description}
        </Text>
      ) : null}

      {actionLabel && onAction ? (
        <Button
          label={actionLabel}
          onPress={onAction}
          variant={buttonVariant}
          className="mt-5 min-h-11 rounded-full px-6"
          loading={loading}
          disabled={disabled}
        />
      ) : null}
    </View>
  );
};
