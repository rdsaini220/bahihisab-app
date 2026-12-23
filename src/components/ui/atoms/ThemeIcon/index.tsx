import React, { memo } from 'react';
import { View, ViewStyle, StyleProp, Image, ImageSourcePropType } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '@/core/hooks/useTheme';
import { colors as existingColors } from '@/core/theme/colors';
import {
  VARIANT_ICON_MAP,
  TRANSACTION_ICONS_SOLID,
  GROUP_ICONS_SOLID,
  ThemeIconVariant,
  ThemeIconFamily,
} from '@/core/constants/ledgerConfig';
import { cn } from '@/utils/cn';

export type { ThemeIconVariant, ThemeIconFamily };
export type ThemeIconShape = 'circle' | 'squircle' | 'rounded';
export type ThemeIconSize = 'sm' | 'md' | 'lg' | number;

export interface ThemeIconProps {
  /** Optional transaction or group type (case-insensitive: 'EXPENSE', 'income', 'LOAN', etc.) */
  type?: string;
  variant?: ThemeIconVariant;
  /** Whether to render solid glyph variant when available */
  solid?: boolean;
  icon?: string;
  imageSource?: ImageSourcePropType;
  iconFamily?: ThemeIconFamily;
  size?: ThemeIconSize;
  shape?: ThemeIconShape;
  gradientColors?: [string, string];
  iconColor?: string;
  bgColor?: string;
  className?: string;
  style?: StyleProp<ViewStyle>;
}

const getVariantConfig = (
  variant: ThemeIconVariant,
  isDark: boolean,
  theme: typeof existingColors
) => {
  switch (variant) {
    case 'income':
      return {
        bgColor: theme.finance.income,
        iconColor: theme.white,
        isGradient: false,
      };
    case 'expense':
      return {
        bgColor: theme.finance.expense,
        iconColor: theme.white,
        isGradient: false,
      };
    case 'investment':
      return {
        bgColor: theme.finance.investment,
        iconColor: theme.white,
        isGradient: false,
      };
    case 'loan':
      return {
        bgColor: theme.finance.loan,
        iconColor: theme.white,
        isGradient: false,
      };
    case 'group':
      return {
        bgColor: isDark ? 'rgba(103, 58, 179, 0.25)' : theme.finance.groupSoft,
        iconColor: isDark ? '#C4B5FD' : theme.finance.group,
        isGradient: false,
      };
    case 'friend':
      return {
        bgColor: isDark ? 'rgba(0, 175, 102, 0.22)' : theme.finance.primarySoft,
        iconColor: isDark ? theme.success : theme.primary,
        isGradient: false,
      };
    case 'transaction':
      return {
        bgColor: isDark ? 'rgba(35, 93, 255, 0.22)' : theme.finance.bankSoft,
        iconColor: isDark ? '#93C5FD' : theme.finance.bank,
        isGradient: false,
      };
    case 'new-group':
    case 'ai':
      return {
        gradientColors: isDark
          ? ([theme.primary, theme.secondary] as [string, string])
          : ([theme.success, theme.primary] as [string, string]),
        iconColor: theme.white,
        isGradient: true,
      };
    case 'add-friend':
      return {
        gradientColors: isDark
          ? ([theme.finance.bank, '#1E3A8A'] as [string, string])
          : ([theme.finance.investment, theme.finance.bank] as [string, string]),
        iconColor: theme.white,
        isGradient: true,
      };
    case 'scan':
      return {
        gradientColors: isDark
          ? ([theme.finance.group, '#4C1D95'] as [string, string])
          : (['#A78BFA', theme.finance.group] as [string, string]),
        iconColor: theme.white,
        isGradient: true,
      };
    case 'add':
    case 'add-transaction':
      return {
        gradientColors: isDark
          ? ([theme.finance.loan, '#78350F'] as [string, string])
          : ([theme.warning, theme.finance.loan] as [string, string]),
        iconColor: theme.white,
        isGradient: true,
      };
    case 'primary':
      return {
        bgColor: isDark ? 'rgba(0, 175, 102, 0.22)' : theme.finance.primarySoft,
        iconColor: isDark ? theme.success : theme.primary,
        isGradient: false,
      };
    case 'custom':
    default:
      return {
        bgColor: undefined,
        iconColor: undefined,
        isGradient: false,
      };
  }
};

const resolveDimensions = (size: ThemeIconSize, shape: ThemeIconShape) => {
  let containerSize = 40;
  let iconSize = 18;

  if (typeof size === 'number') {
    containerSize = size;
    iconSize = Math.round(size * 0.45);
  } else if (size === 'sm') {
    containerSize = 28;
    iconSize = 14;
  } else if (size === 'md') {
    containerSize = 40;
    iconSize = 16;
  } else if (size === 'lg') {
    containerSize = 48;
    iconSize = 22;
  }

  let borderRadius = 999;
  if (shape === 'squircle') {
    borderRadius = size === 'lg' ? 14 : size === 'sm' ? 8 : 12;
  } else if (shape === 'rounded') {
    borderRadius = size === 'sm' ? 6 : 8;
  }

  return { containerSize, iconSize, borderRadius };
};

export const ThemeIcon = memo<ThemeIconProps>(
  ({
    type,
    variant,
    solid = false,
    icon,
    imageSource,
    iconFamily,
    size = 'md',
    shape = 'squircle',
    gradientColors,
    iconColor,
    bgColor,
    className,
    style,
  }) => {
    const { colors, isDark } = useTheme();

    // Normalize type or variant (e.g. "EXPENSE" -> "expense", "LOAN" -> "loan")
    const rawType = (type || variant || 'primary').toLowerCase();
    const resolvedVariant = (
      rawType === 'loan' || rawType === 'emi'
        ? 'loan'
        : rawType === 'expense'
          ? 'expense'
          : rawType === 'income'
            ? 'income'
            : rawType === 'investment'
              ? 'investment'
              : rawType === 'friend'
                ? 'friend'
                : rawType === 'group'
                  ? 'group'
                  : rawType === 'settlement'
                    ? 'transaction'
                    : rawType
    ) as ThemeIconVariant;

    const config = getVariantConfig(resolvedVariant, isDark, colors);
    const { containerSize, iconSize, borderRadius } = resolveDimensions(size, shape);

    const defaultIconConfig = VARIANT_ICON_MAP[resolvedVariant];
    let defaultIcon = defaultIconConfig?.icon || '';

    // Support solid icon variant when requested
    if (solid) {
      const upper = (type || variant || '').toUpperCase();
      if (upper in TRANSACTION_ICONS_SOLID) {
        defaultIcon = TRANSACTION_ICONS_SOLID[upper as keyof typeof TRANSACTION_ICONS_SOLID];
      } else if (upper in GROUP_ICONS_SOLID) {
        defaultIcon = GROUP_ICONS_SOLID[upper as keyof typeof GROUP_ICONS_SOLID];
      }
    }

    const activeIcon = icon || defaultIcon;
    const activeIconFamily = iconFamily || defaultIconConfig?.iconFamily || 'Ionicons';

    const activeGradientColors = gradientColors || config.gradientColors;
    const isGradient = Boolean(activeGradientColors && (config.isGradient || gradientColors));
    const activeBgColor = bgColor || config.bgColor || 'transparent';
    const activeIconColor =
      iconColor || config.iconColor || (isDark ? colors.white : colors.foreground);

    const renderIcon = () => {
      if (imageSource) {
        return (
          <Image
            source={imageSource}
            style={{
              width: iconSize + 2,
              height: iconSize + 2,
              tintColor: activeIconColor,
            }}
            resizeMode="contain"
          />
        );
      }

      if (!activeIcon) return null;

      if (activeIconFamily === 'MaterialCommunityIcons') {
        return (
          <MaterialCommunityIcons
            name={activeIcon as React.ComponentProps<typeof MaterialCommunityIcons>['name']}
            size={iconSize}
            color={activeIconColor}
          />
        );
      }
      return (
        <Ionicons
          name={activeIcon as React.ComponentProps<typeof Ionicons>['name']}
          size={iconSize}
          color={activeIconColor}
        />
      );
    };

    if (isGradient && activeGradientColors) {
      return (
        <LinearGradient
          colors={activeGradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[
            {
              width: containerSize,
              height: containerSize,
              borderRadius,
              overflow: 'hidden',
              alignItems: 'center',
              justifyContent: 'center',
            },
            style,
          ]}
          className={cn('shadow-xs', className)}>
          {renderIcon()}
        </LinearGradient>
      );
    }

    return (
      <View
        style={[
          {
            width: containerSize,
            height: containerSize,
            backgroundColor: activeBgColor,
            borderRadius,
            overflow: 'hidden',
            alignItems: 'center',
            justifyContent: 'center',
          },
          style,
        ]}
        className={className}>
        {renderIcon()}
      </View>
    );
  }
);

ThemeIcon.displayName = 'ThemeIcon';
