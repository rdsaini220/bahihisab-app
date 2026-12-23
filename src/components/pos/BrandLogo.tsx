import React, { memo } from 'react';
import { View } from 'react-native';
import { Text, type TextSize } from '@/components/ui/atoms/Text';
import { BRAND_CONFIG } from '@/core/config/brand';
import { cn } from '@/utils/cn';

interface BrandLogoProps {
  size?: TextSize;
  showTagline?: boolean;
  className?: string;
}

const BrandLogoComponent: React.FC<BrandLogoProps> = ({
  size = 'h4',
  showTagline = false,
  className,
}) => (
  <View className={cn('items-start', className)}>
    <Text size={size} className="font-bold tracking-tight text-foreground">
      {BRAND_CONFIG.namePrefix}
      <Text size={size} className="font-bold tracking-tight text-primary">
        {BRAND_CONFIG.nameAccent}
      </Text>
    </Text>
    {showTagline && (
      <Text size="l1" variant="muted" className="mt-0.5 font-medium">
        {BRAND_CONFIG.tagline}
      </Text>
    )}
  </View>
);

export const BrandLogo = memo(BrandLogoComponent);
