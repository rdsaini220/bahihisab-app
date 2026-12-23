import React, { memo } from 'react';
import { TouchableOpacity } from 'react-native';
import { Text } from '@/components/ui/atoms/Text';
import { cn } from '@/utils/cn';

export interface SelectorButtonProps {
  label: string | number;
  isSelected: boolean;
  onPress: () => void;
  flex?: boolean;
  disabled?: boolean;
}

export const SelectorButton: React.FC<SelectorButtonProps> = memo(({
  label,
  isSelected,
  onPress,
  flex = false,
  disabled = false,
}) => {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.7}
      className={cn(
        flex ? "flex-1 py-3 items-center rounded-md" : "w-[30%] py-3 mb-2 items-center rounded-sm",
        isSelected ? "bg-primary shadow-sm" : "bg-muted border border-border/40",
        disabled && "opacity-40 bg-muted/40"
      )}
    >
      <Text
        className={cn(
          "font-semibold text-sm",
          isSelected ? "text-primary-foreground font-bold" : "text-foreground",
          disabled && "text-muted-foreground/40 font-normal"
        )}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
});
