import React, { memo } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '@/components/ui/atoms/Text';
import { cn } from '@/utils/cn';

export type SyncPillStatus = 'synced' | 'pending' | 'syncing' | 'offline';

interface SyncStatusPillProps {
  status: SyncPillStatus;
  pendingCount?: number;
  onPress?: () => void;
}

const STATUS_STYLE: Record<SyncPillStatus, { wrap: string; dot: string; label: string }> = {
  synced: {
    wrap: 'bg-success-soft border-success/30',
    dot: 'bg-success',
    label: 'Synced',
  },
  pending: {
    wrap: 'bg-warning-soft border-warning/40',
    dot: 'bg-warning',
    label: 'Pending',
  },
  syncing: {
    wrap: 'bg-info-soft border-info/30',
    dot: 'bg-info',
    label: 'Syncing...',
  },
  offline: {
    wrap: 'bg-error-soft border-error/30',
    dot: 'bg-error',
    label: 'Offline',
  },
};

const SyncStatusPillComponent: React.FC<SyncStatusPillProps> = ({
  status,
  pendingCount = 0,
  onPress,
}) => {
  const cfg = STATUS_STYLE[status];
  const text =
    status === 'pending' && pendingCount > 0 ? `${pendingCount} Pending` : cfg.label;

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      hitSlop={8}
      className={cn(
        'flex-row items-center gap-1.5 rounded-full border px-2.5 py-1 active:opacity-70',
        cfg.wrap
      )}>
      <View className={cn('h-2 w-2 rounded-full', cfg.dot)} />
      <Text size="c1" className="font-semibold text-foreground">
        {text}
      </Text>
    </Pressable>
  );
};

export const SyncStatusPill = memo(SyncStatusPillComponent);
