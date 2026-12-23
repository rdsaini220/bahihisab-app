import React from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/components/ui/atoms/Text';
import { cn } from '@/utils/cn';
import { useTheme } from '@/core/hooks/useTheme';
import { Badge } from '@/components/ui/atoms/Badge';

interface ActionCardProps {
  onPress: () => void;
  label: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  badgeText?: string;
  className?: string;
  iconContainerClassName?: string;
  iconColor?: string;
  badgeClassName?: string;
  badgeTextClassName?: string;
  titleClassName?: string;
  subtitleClassName?: string;
}

export const ActionCard: React.FC<ActionCardProps> = ({
  onPress,
  label,
  subtitle,
  icon,
  badgeText,
  className,
  iconContainerClassName,
  iconColor,
  badgeClassName,
  badgeTextClassName,
  titleClassName,
  subtitleClassName,
}) => {
  const { colors, isDark } = useTheme();

  return (
    <Pressable
      android_ripple={{
        color: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)',
        borderless: false,
      }}
      onPress={onPress}
      className={cn(
        'bg-card border-border flex-1 overflow-hidden rounded-md border p-4',
        className
      )}>
      <View className="mb-4 flex-row items-start justify-between">
        <View
          className={cn(
            'bg-primary/20 h-10 w-10 items-center justify-center rounded-xl',
            iconContainerClassName
          )}>
          <Ionicons name={icon} size={20} color={iconColor || colors.primary} />
        </View>

        {badgeText ? (
          <Badge
            label={badgeText}
            className={cn('border-border border bg-transparent', badgeClassName)}
            labelClassName={cn('text-muted-foreground', badgeTextClassName)}
          />
        ) : null}
      </View>

      <View>
        <Text
          className={cn('text-foreground text-[15px] font-bold tracking-tight', titleClassName)}>
          {label}
        </Text>
        <Text className={cn('text-muted-foreground text-[12px] font-medium', subtitleClassName)}>
          {subtitle}
        </Text>
      </View>
    </Pressable>
  );
};
