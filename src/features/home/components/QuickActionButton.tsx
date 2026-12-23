import React from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/core/hooks/useTheme';
import { Text } from '@/components/ui/atoms/Text';
import { LinearGradient } from 'expo-linear-gradient';

// Static color constants for QuickActionButtons (Prevents memo break due to new array references)
export const GROUP_COLORS_DARK: [string, string] = ['#1E1B4B', '#312E81'];
export const GROUP_COLORS_LIGHT: [string, string] = ['#E0E7FF', '#C7D2FE'];
export const TX_COLORS_DARK: [string, string] = ['#022C22', '#064E3B'];
export const TX_COLORS_LIGHT: [string, string] = ['#D1FAE5', '#A7F3D0'];

interface QuickActionButtonProps {
  onPress: () => void;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  className?: string;
  gradientColors?: [string, string];
  iconBgColor?: string;
  iconColor?: string;
  textColor?: string;
}

export const QuickActionButton: React.FC<QuickActionButtonProps> = ({
  onPress,
  label,
  icon,
  className = '',
  gradientColors,
  iconBgColor,
  iconColor,
  textColor,
}) => {
  const { colors, isDark } = useTheme();

  const content = (
    <>
      <View
        className="mr-2 h-10 w-10 items-center justify-center rounded-xs"
        style={{ backgroundColor: iconBgColor || colors.primary + '20' }}>
        <Ionicons name={icon} size={20} color={iconColor || colors.primary} />
      </View>
      <Text
        className={`text-[13px] font-extrabold tracking-wide ${!textColor && gradientColors ? 'text-primary-foreground' : !textColor ? 'text-foreground' : ''}`}
        style={textColor ? { color: textColor } : undefined}>
        {label}
      </Text>
    </>
  );

  return (
    <Pressable
      android_ripple={{
        color: gradientColors
          ? `${colors.primaryForeground}33`
          : isDark
            ? colors.dark.topBorder
            : colors.topBorder,
        borderless: false,
      }}
      onPress={onPress}
      className={`flex-1 overflow-hidden ${className}`}>
      <View
        className={`flex-1 overflow-hidden rounded-sm ${!gradientColors ? 'bg-card border-border border' : ''}`}>
        {gradientColors ? (
          <LinearGradient
            colors={gradientColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ padding: 14, flexDirection: 'row', alignItems: 'center' }}>
            {content}
          </LinearGradient>
        ) : (
          <View className="flex-row items-center justify-start p-4">{content}</View>
        )}
      </View>
    </Pressable>
  );
};
