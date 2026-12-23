import React, { memo } from 'react';
import { Pressable, ImageSourcePropType, StyleProp, ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Text, TextSize } from '@/components/ui/atoms/Text';
import {
  ThemeIcon,
  ThemeIconVariant,
  ThemeIconFamily,
  ThemeIconSize,
} from '@/components/ui/atoms/ThemeIcon';
import { cn } from '@/utils/cn';

export interface ActionItemProps {
  label: string;
  icon?: string;
  imageSource?: ImageSourcePropType;
  iconFamily?: ThemeIconFamily;
  variant?: ThemeIconVariant;
  gradientColors?: [string, string];
  iconBgColor?: string;
  iconColor?: string;
  layout?: 'pill' | 'tile';
  onPress: () => void;
  className?: string;
  tileIconSize?: ThemeIconSize;
  tileLabelSize?: TextSize;
  tileLabelLines?: number;
  tileStyle?: StyleProp<ViewStyle>;
}

export const ActionItem = memo<ActionItemProps>(
  ({
    label,
    icon,
    imageSource,
    iconFamily,
    variant = 'primary',
    gradientColors,
    iconBgColor,
    iconColor,
    layout = 'tile',
    onPress,
    className,
    tileIconSize = 'lg',
    tileLabelSize = 'l1',
    tileLabelLines = 1,
    tileStyle,
  }) => {
    const handlePress = () => {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } catch {
        // Haptics fallback
      }
      onPress();
    };

    if (layout === 'pill') {
      return (
        <Pressable
          onPress={handlePress}
          className={cn(
            'border-border bg-card flex-1 flex-row items-center rounded-full border p-1.5 pr-3 active:scale-[0.98] active:opacity-75',
            className
          )}>
          <ThemeIcon
            icon={icon}
            imageSource={imageSource}
            iconFamily={iconFamily}
            variant={variant}
            gradientColors={gradientColors}
            bgColor={iconBgColor}
            iconColor={iconColor}
            size="md"
            shape="circle"
          />
          <Text numberOfLines={1} size="l1" className="text-foreground ml-2 flex-1 font-semibold">
            {label}
          </Text>
        </Pressable>
      );
    }

    // Default: 'tile' layout (1-row or grid hub)
    return (
      <Pressable
        onPress={handlePress}
        style={tileStyle}
        className={cn(
          'min-w-0 flex-1 items-center justify-center overflow-hidden rounded-sm active:scale-[0.96] active:opacity-80',
          className
        )}>
        <ThemeIcon
          icon={icon}
          imageSource={imageSource}
          iconFamily={iconFamily}
          variant={variant}
          gradientColors={gradientColors}
          bgColor={iconBgColor}
          iconColor={iconColor}
          size={tileIconSize}
          shape="squircle"
        />
        <Text
          numberOfLines={tileLabelLines}
          size={tileLabelSize}
          className="text-foreground mt-2 text-center font-medium">
          {label}
        </Text>
      </Pressable>
    );
  }
);

ActionItem.displayName = 'ActionItem';
