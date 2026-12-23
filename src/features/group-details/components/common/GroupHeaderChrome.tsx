import React, { memo } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppPressable } from '@/components/ui/atoms/AppPressable';
import { useTheme } from '@/core/hooks/useTheme';

interface GroupHeaderActionsProps {
  onInsightsPress?: () => void;
  onRemindPress?: () => void;
  onMorePress?: () => void;
  showInsights?: boolean;
  showRemind?: boolean;
  hasUnreadReminders?: boolean;
}

const GroupHeaderActionsComponent: React.FC<GroupHeaderActionsProps> = ({
  onInsightsPress,
  onRemindPress,
  onMorePress,
  showInsights = true,
  showRemind = false,
  hasUnreadReminders = false,
}) => {
  const { colors, isDark } = useTheme();
  const iconColor = isDark ? colors.dark.foreground : colors.foreground;

  return (
    <View className="shrink-0 flex-row items-center gap-1.5">
      {showInsights && onInsightsPress && (
        <AppPressable
          onPress={onInsightsPress}
          haptic="light"
          clipOverflow
          accessibilityRole="button"
          accessibilityLabel="View Insights"
          className="bg-muted border-border/50 h-9 w-9 items-center justify-center rounded-md border">
          <Ionicons name="bar-chart-outline" size={17} color={iconColor} />
        </AppPressable>
      )}

      {showRemind && onRemindPress && (
        <AppPressable
          onPress={onRemindPress}
          haptic="light"
          clipOverflow
          accessibilityRole="button"
          accessibilityLabel="Group Reminders"
          className="bg-muted border-border/50 relative h-9 w-9 items-center justify-center rounded-md border">
          <Ionicons name="notifications-outline" size={17} color={iconColor} />
          {hasUnreadReminders && (
            <View className="bg-error border-card absolute top-1.5 right-1.5 h-2 w-2 rounded-full border" />
          )}
        </AppPressable>
      )}

      {onMorePress && (
        <AppPressable
          onPress={onMorePress}
          haptic="light"
          clipOverflow
          accessibilityRole="button"
          accessibilityLabel="Group Settings"
          className="bg-muted border-border/50 h-9 w-9 items-center justify-center rounded-md border">
          <Ionicons name="settings-outline" size={17} color={iconColor} />
        </AppPressable>
      )}
    </View>
  );
};

export const GroupHeaderActions = memo(GroupHeaderActionsComponent);
