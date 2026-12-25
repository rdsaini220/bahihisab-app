import React, { useEffect, useState } from 'react';
import { Image, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/components/ui/atoms/Text';
import { useTheme } from '@/core/hooks/useTheme';
import { cn } from '@/utils/cn';

interface ShopLogoAvatarProps {
  name?: string | null;
  logoUrl?: string | null;
  size?: number;
  roundedClassName?: string;
  showCameraBadge?: boolean;
  className?: string;
}

function getInitials(name?: string | null): string {
  const cleaned = (name ?? '').trim();
  if (!cleaned) return 'BH';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export const ShopLogoAvatar: React.FC<ShopLogoAvatarProps> = ({
  name,
  logoUrl,
  size = 40,
  roundedClassName = 'rounded-xl',
  showCameraBadge = false,
  className,
}) => {
  const { colors } = useTheme();
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [logoUrl]);

  const showImage = Boolean(logoUrl) && !imgFailed;

  return (
    <View style={{ width: size, height: size }} className={cn('relative shrink-0', className)}>
      <View
        style={{ width: size, height: size }}
        className={cn(
          'items-center justify-center overflow-hidden',
          roundedClassName,
          showImage ? 'border border-border bg-white' : 'bg-secondary'
        )}>
        {showImage ? (
          <Image
            source={{ uri: logoUrl as string }}
            style={{ width: size, height: size }}
            resizeMode="cover"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <Text
            style={{ fontSize: Math.max(11, Math.round(size * 0.34)), lineHeight: Math.max(14, Math.round(size * 0.42)) }}
            className="font-bold text-highlight">
            {getInitials(name)}
          </Text>
        )}
      </View>
      {showCameraBadge ? (
        <View
          style={{ width: 24, height: 24, borderWidth: 2, borderColor: colors.card }}
          className="absolute -bottom-1 -right-1 items-center justify-center rounded-full bg-primary">
          <Ionicons name="camera" size={12} color="#FFFFFF" />
        </View>
      ) : null}
    </View>
  );
};
