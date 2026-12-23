import React, { memo } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/components/ui/atoms/Text';
import { useTheme } from '@/core/hooks/useTheme';
import { cn } from '@/utils/cn';

export interface ContextActionCardProps {
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  primaryColor?: string;
  chevronColor?: string;
  className?: string;
}

/**
 * Reusable single action button card for context selection (e.g., Add Friend, Create Group).
 */
export const ContextActionCard: React.FC<ContextActionCardProps> = memo(({
  title,
  subtitle,
  icon,
  onPress,
  primaryColor,
  chevronColor,
  className,
}) => {
  const { colors: themeColors, isDark } = useTheme();
  const resolvedPrimaryColor = primaryColor || themeColors.primary;
  const resolvedChevronColor =
    chevronColor || (isDark ? themeColors.gray[500] : themeColors.gray[400]);

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      className={cn(
        'flex-1 flex-row items-center bg-card p-3 rounded-md border border-dashed border-border',
        className
      )}
    >
      <View className="w-9 h-9 rounded-xl bg-primary/10 border border-dashed border-primary/20 items-center justify-center mr-2">
        <Ionicons name={icon} size={16} color={resolvedPrimaryColor} />
      </View>
      <View className="flex-1 mr-1">
        <Text className="text-foreground font-bold text-xs" numberOfLines={1}>
          {title}
        </Text>
        <Text className="text-muted-foreground text-[10px]" numberOfLines={1}>
          {subtitle}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={14} color={resolvedChevronColor} />
    </TouchableOpacity>
  );
});

ContextActionCard.displayName = 'ContextActionCard';

export const ContextActionButton = ContextActionCard;

export interface ContextActionCardsProps {
  onAddFriend: () => void;
  onCreateGroup: () => void;
  primaryColor?: string;
  chevronColor?: string;
  className?: string;
}

/**
 * Two-column action cards row for creating offline friends or new groups.
 */
export const ContextActionCards: React.FC<ContextActionCardsProps> = memo(({
  onAddFriend,
  onCreateGroup,
  primaryColor,
  chevronColor,
  className,
}) => {
  return (
    <View className={cn('flex-row items-center gap-x-2.5 mb-3', className)}>
      {/* 1. Add New Friend (50%) */}
      <ContextActionCard
        title="Add Friend"
        subtitle="Offline friend"
        icon="person-add"
        onPress={onAddFriend}
        primaryColor={primaryColor}
        chevronColor={chevronColor}
      />

      {/* 2. Create New Group (50%) */}
      <ContextActionCard
        title="Create Group"
        subtitle="Split with group"
        icon="people"
        onPress={onCreateGroup}
        primaryColor={primaryColor}
        chevronColor={chevronColor}
      />
    </View>
  );
});

ContextActionCards.displayName = 'ContextActionCards';
