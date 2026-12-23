import React, { useState, useEffect } from 'react';
import { View } from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../Text';
import { colors } from '@/core/theme/colors';
import { cn } from '@/utils/cn';
import { logger } from '@/core/lib/logger';

interface AvatarProps {
  source?: string;
  name?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  className?: string;
  border?: boolean;
  /** Inject custom content (icon, etc.) instead of the default fallback chain */
  children?: React.ReactNode;
  fallbackBg?: string;
  fallbackTextColor?: string;
  initialsLength?: number;
}

const sizeMap = {
  xs: 'w-6 h-6',
  sm: 'w-8 h-8',
  md: 'w-10 h-10',
  lg: 'w-12 h-12',
  xl: 'w-16 h-16',
  '2xl': 'w-24 h-24',
};

const textSizeMap = {
  xs: 'text-[10px]',
  sm: 'text-xs',
  md: 'text-sm font-semibold',
  lg: 'text-base font-bold',
  xl: 'text-lg font-bold',
  '2xl': 'text-2xl font-bold',
};

const iconSizeMap = {
  xs: 12,
  sm: 16,
  md: 20,
  lg: 24,
  xl: 32,
  '2xl': 48,
};

/**
 * Robust initials extractor:
 * - Prioritizes alphabetical words ("Aadarsh SBI" -> "A")
 * - If text is only phone numbers / digits / symbols ("+919829639336"), returns '' to cleanly fall back to person icon.
 */
const extractInitials = (text?: string, maxLen = 2): string => {
  if (!text || !text.trim()) return '';
  const clean = text.trim();

  // Find all words that start with an alphanumeric character, stripping leading symbols like +, (, etc.
  const words = clean
    .split(/[\s,.-]+/)
    .map((w) => w.replace(/^[^a-zA-Z0-9]+/, ''))
    .filter(Boolean);

  // If there are words starting with alphabetic letters, use them
  const alphaWords = words.filter((w) => /^[a-zA-Z]/.test(w));
  if (alphaWords.length > 0) {
    return alphaWords
      .map((w) => w[0])
      .join('')
      .substring(0, maxLen)
      .toUpperCase();
  }

  // If name is only digits/symbols (phone numbers, etc.), return empty to render clean icon
  return '';
};

export const Avatar: React.FC<AvatarProps> = ({
  source,
  name,
  size = 'md',
  className = '',
  border = false,
  children,
  fallbackBg = 'bg-primary-soft',
  fallbackTextColor = 'text-primary',
  initialsLength = 2,
}) => {
  const [imgError, setImgError] = useState(false);

  // Reset imgError whenever source changes (crucial for recycled FlatList items)
  useEffect(() => {
    setImgError(false);
  }, [source]);

  const sizeClass = sizeMap[size];
  const borderClass = border ? 'border-2 border-background' : '';

  // Android Contacts ContentProvider URIs (content://com.android.contacts/...) cannot be rendered by expo-image
  const isUnrenderableUri =
    typeof source === 'string' &&
    (source.startsWith('content://com.android.contacts') ||
      source.startsWith('content://contacts'));

  // Only attempt image render if source is a non-empty string, not an unrenderable content URI, and hasn't errored
  const hasValidSource =
    typeof source === 'string' && source.trim().length > 0 && !isUnrenderableUri && !imgError;

  const initials = extractInitials(name, initialsLength);

  return (
    <View
      className={cn(
        sizeClass,
        'bg-muted items-center justify-center overflow-hidden rounded-full',
        borderClass,
        className
      )}>
      {children ? (
        // Custom content slot (e.g. icon injected by AvatarGroup)
        <View className="h-full w-full items-center justify-center">{children}</View>
      ) : (
        <View className="relative h-full w-full items-center justify-center">
          {/* Always render fallback (initials or person icon) underneath */}
          {initials ? (
            <View className={cn('absolute inset-0 items-center justify-center', fallbackBg)}>
              <Text
                className={cn(
                  textSizeMap[size],
                  'font-black uppercase',
                  fallbackTextColor
                )}>
                {initials}
              </Text>
            </View>
          ) : (
            <View className="bg-muted absolute inset-0 items-center justify-center">
              <Ionicons name="person-outline" size={iconSizeMap[size]} color={colors.gray[600]} />
            </View>
          )}

          {/* If valid source, render ExpoImage on top (fades in smoothly over fallback) */}
          {hasValidSource && (
            <ExpoImage
              source={{ uri: source }}
              style={{ width: '100%', height: '100%' }}
              className="h-full w-full"
              contentFit="cover"
              transition={200}
              cachePolicy="memory-disk"
              priority="high"
              onError={(e) => {
                logger.warn('Avatar image failed to load', e.error, source);
                // Silently fall through to initials / icon fallback
                setImgError(true);
              }}
            />
          )}
        </View>
      )}
    </View>
  );
};
