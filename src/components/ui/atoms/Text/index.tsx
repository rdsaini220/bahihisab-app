import React, { memo } from 'react';
import { Text as RNText, StyleProp, TextStyle, Platform } from 'react-native';
import { cn } from '@/utils/cn';
import { useShopStore } from '@/core/store/shop.store';

export type TextSize =
  | 'd1'
  | 'd2'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'h4'
  | 's1'
  | 's2'
  | 'p1'
  | 'b1'
  | 'p2'
  | 'b2'
  | 'l1'
  | 'c1'
  | 'l2'
  | 'l3';

export type TextVariant = 'default' | 'muted' | 'primary' | 'success' | 'error';

export interface TextProps {
  children: React.ReactNode;
  variant?: TextVariant;
  size?: TextSize;
  className?: string;
  numberOfLines?: number;
  style?: StyleProp<TextStyle>;
  onPress?: () => void;
  maxFontSizeMultiplier?: number;
}

const SIZE_STYLES: Record<TextSize, string> = {
  d1: 'text-[64px] leading-[70px]',
  d2: 'text-[48px] leading-[52px]',
  h1: 'text-[40px] leading-[46px]',
  h2: 'text-[32px] leading-[40px]',
  h3: 'text-[28px] leading-[36px]',
  h4: 'text-[24px] leading-[32px]',
  s1: 'text-[20px] leading-[28px]',
  s2: 'text-[18px] leading-[26px]',
  p1: 'text-[16px] leading-[24px]',
  b1: 'text-[15px] leading-[20px]',
  p2: 'text-[14px] leading-[20px]',
  b2: 'text-[13px] leading-[18px]',
  l1: 'text-[12px] leading-[18px]',
  c1: 'text-[11px] leading-[16px]',
  l2: 'text-[10px] leading-[16px]',
  l3: 'text-[8px] leading-[16px]',
};

const VARIANT_STYLES: Record<TextVariant, string> = {
  default: 'text-foreground',
  muted: 'text-muted-foreground',
  primary: 'text-primary',
  success: 'text-success',
  error: 'text-error',
};

/**
 * Android Text Layout Optimization:
 * Sets includeFontPadding: false for Latin scripts; preserves font padding
 * for Devanagari ('hi') so tall matras never clip on Android.
 */
function resolveAndroidTextStyles(
  style: StyleProp<TextStyle> | undefined,
  isDevanagari: boolean
): StyleProp<TextStyle> {
  if (Platform.OS !== 'android') return style;
  return [{ includeFontPadding: isDevanagari }, style];
}

const TextComponent: React.FC<TextProps> = ({
  children,
  variant = 'default',
  size = 'p1',
  className = '',
  numberOfLines,
  style,
  onPress,
  maxFontSizeMultiplier = 1.2,
}) => {
  const isDevanagari = useShopStore((s) => s.locale === 'hi');
  const resolvedStyle = resolveAndroidTextStyles(style, isDevanagari);

  return (
    <RNText
      numberOfLines={numberOfLines}
      onPress={onPress}
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      className={cn('font-sans', SIZE_STYLES[size], VARIANT_STYLES[variant], className)}
      style={resolvedStyle}>
      {children}
    </RNText>
  );
};

export const Text = memo(TextComponent);
