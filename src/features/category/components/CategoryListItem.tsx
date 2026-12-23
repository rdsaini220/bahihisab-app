import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Text } from '@/components/ui/atoms/Text';
import { CategoryIcon } from './CategoryIcon';
import { Category } from '../types';
import { colors } from '@/core/theme/colors';

import { cn } from '@/utils/cn';

interface CategoryListItemProps {
  item: Category;
  onPress?: () => void;
  isSelected?: boolean;
  rightAction?: React.ReactNode;
}

export const CategoryListItem = ({ item, onPress, isSelected, rightAction }: CategoryListItemProps) => {
  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={onPress}
      disabled={!onPress}
      className={cn(
        "rounded-md flex-row items-center justify-between py-4 px-4 mb-1 mx-4",
        isSelected ? 'bg-primary/5 border border-primary/40 ' : 'bg-muted'
      )}
    >
      <View className="flex-row items-center flex-1">
        <View
          className={cn(
            "w-10 h-10 rounded-xl items-center justify-center mr-4",
            isSelected ? 'bg-primary/10' : 'bg-background'
          )}
        >
          <CategoryIcon
            icon={item.icon}
            iconType={item.icon_type}
            color={isSelected ? colors.primary : colors.gray[500]}
            size={20}
          />
        </View>
        <View className="flex-1">
          <Text
            variant="default"
            size="p1"
            className={cn("text-base", isSelected ? 'font-bold text-foreground' : 'text-foreground')}
          >
            {item.name}
          </Text>
          {item.description && !isSelected && (
            <Text variant="muted" size="p2" className="mt-0.5" numberOfLines={1}>
              {item.description}
            </Text>
          )}
        </View>
      </View>
      {rightAction && (
        <View className="ml-2">
          {rightAction}
        </View>
      )}
    </TouchableOpacity>
  );
};
