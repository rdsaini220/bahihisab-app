import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/components/ui/atoms/Text';
import { useTheme } from '@/core/hooks/useTheme';
import {
  TRANSACTION_ICONS_SOLID,
  TRANSACTION_COLORS,
  TRANSACTION_BG_CLASSES,
  TRANSACTION_TEXT_CLASSES,
  TRANSACTION_BORDER_CLASSES,
} from '@/core/constants/ledgerConfig';

export interface TransactionTypeOption {
  value: string;
  label: string;
  icon?: string;
}

interface TransactionTypeSelectorProps {
  selectedType: string;
  availableTypes: TransactionTypeOption[];
  onSelectType: (type: string) => void;
  isLoading?: boolean;
}

export const TransactionTypeSelectorSkeleton: React.FC = () => {
  return (
    <View className="px-5 pt-1 pb-3">
      <View className="flex-row items-center justify-between gap-1.5">
        {Array.from({ length: 4 }).map((_, index) => (
          <View
            key={`type-skeleton-${index}`}
            className="flex-1 relative py-2.5 px-0.5 items-center justify-center rounded-sm border bg-card border-border/80"
          >
            {/* Icon Skeleton */}
            <View className="w-9 h-9 rounded-full bg-muted animate-pulse mb-1.5" />

            {/* Label Skeleton */}
            <View className="w-11 h-2.5 rounded-xs bg-muted animate-pulse" />
          </View>
        ))}
      </View>
    </View>
  );
};

export const TransactionTypeSelector: React.FC<TransactionTypeSelectorProps> = ({
  selectedType,
  availableTypes,
  onSelectType,
  isLoading = false,
}) => {
  const { colors } = useTheme();

  const handleSelect = (val: string) => {
    if (val !== selectedType) {
      try {
        Haptics.selectionAsync();
      } catch {
        // Fallback gracefully on devices without haptics
      }
      onSelectType(val);
    }
  };

  if (isLoading || availableTypes.length === 0) {
    return <TransactionTypeSelectorSkeleton />;
  }

  const emptySlotsCount = availableTypes.length <= 2 ? Math.max(0, 4 - availableTypes.length) : 0;

  return (
    <View className="px-5 pt-1 pb-3">
      <View className="flex-row items-center justify-between gap-1.5">
        {availableTypes.map((item) => {
          const isSelected = item.value === selectedType;
          const typeKey = item.value as keyof typeof TRANSACTION_COLORS;

          const cardColor = TRANSACTION_COLORS[typeKey] || colors.primary;
          const activeBg = TRANSACTION_BG_CLASSES[typeKey] || 'bg-primary-soft';
          const softBg = TRANSACTION_BG_CLASSES[typeKey] || 'bg-primary-soft';
          const textClass = TRANSACTION_TEXT_CLASSES[typeKey] || 'text-primary';
          const borderClass = TRANSACTION_BORDER_CLASSES[typeKey] || 'border-primary';
          const iconName = TRANSACTION_ICONS_SOLID[typeKey] || 'pricetag';

          return (
            <TouchableOpacity
              key={item.value}
              activeOpacity={0.75}
              onPress={() => handleSelect(item.value)}
              className={`flex-1 relative py-2.5 px-0.5 items-center justify-center rounded-sm border ${
                isSelected
                  ? `${activeBg} ${borderClass} border-[1.5px]`
                  : 'bg-card border-border/80'
              }`}
            >
              {/* Selected Checkmark Badge */}
              {isSelected && (
                <View
                  style={{ backgroundColor: cardColor }}
                  className="absolute top-1.5 right-1.5 w-3.5 h-3.5 rounded-full items-center justify-center z-10"
                >
                  <Ionicons name="checkmark" size={9} color="#ffffff" />
                </View>
              )}

              {/* Icon Container with Theme Soft Background Class */}
              <View
                className={`w-9 h-9 rounded-full items-center justify-center mb-1.5 ${
                  isSelected ? 'bg-transparent' : softBg
                }`}
              >
                <Ionicons name={iconName} size={19} color={cardColor} />
              </View>

              {/* Label */}
              <Text
                variant="default"
                size="l2"
                numberOfLines={1}
                className={`text-center text-[11px] ${
                  isSelected ? `${textClass} font-bold` : 'text-foreground/80 font-semibold'
                }`}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}

        {/* Empty slots to maintain proportions for 1-2 items */}
        {Array.from({ length: emptySlotsCount }).map((_, index) => (
          <View key={`empty-slot-${index}`} className="flex-1" />
        ))}
      </View>
    </View>
  );
};

