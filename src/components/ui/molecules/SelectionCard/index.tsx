import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/components/ui/atoms/Text';
import { useTheme } from '@/core/hooks/useTheme';
import { cn } from '@/utils/cn';

export interface SelectionCardProps {
  title: string;
  description?: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  selected: boolean;
  onPress: () => void;
  className?: string;
}

export const SelectionCard: React.FC<SelectionCardProps> = ({
  title,
  description,
  icon,
  selected,
  onPress,
  className,
}) => {
  const { colors, isDark } = useTheme();

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      className={cn(
        'rounded-sm p-4.5 border-[1.5px] flex-row items-center bg-card transition-colors',
        selected ? 'border-primary bg-primary/5' : 'border-border',
        className
      )}
    >
      <View 
        className={cn(
          "w-12 h-12 rounded-2xl justify-center items-center mr-4",
          selected ? "bg-primary/10 border border-primary/20" : "bg-muted"
        )}
      >
        <Ionicons
          name={icon}
          size={22}
          color={selected ? colors.primary : isDark ? colors.gray[400] : colors.gray[600]}
        />
      </View>
      <View className="flex-1">
        <Text className="font-bold text-foreground text-base mb-1">{title}</Text>
        {description && (
          <Text className="text-xs text-muted-foreground">{description}</Text>
        )}
      </View>
      {selected && (
        <View className="absolute top-3 right-3 w-5 h-5 rounded-full bg-primary justify-center items-center shadow-sm">
          <Ionicons name="checkmark" size={12} color="white" />
        </View>
      )}
    </TouchableOpacity>
  );
};
