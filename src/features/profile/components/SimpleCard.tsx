import React from 'react';
import { View } from 'react-native';
import { Text } from '@/components/ui/atoms/Text';
import { cn } from '@/utils/cn';

export interface SimpleCardProps {
  title?: string;
  subtitle?: string;
  variant?: 'default' | 'primary' | 'error' | 'muted';
  headerRight?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

export const SimpleCard: React.FC<SimpleCardProps> = ({
  title,
  subtitle,
  variant = 'default',
  headerRight,
  className,
  children,
}) => {
  const variantStyles = {
    default: 'border-border/40 bg-card',
    primary: 'border-primary/20 bg-primary/5',
    error: 'border-error/20 bg-error/5',
    muted: 'border-border/30 bg-muted/20',
  };

  return (
    <View className={cn('mb-3 rounded-sm border p-4', variantStyles[variant], className)}>
      {(title || headerRight) && (
        <View className="mb-3 flex-row items-center justify-between">
          <View className="mr-2 flex-1">
            {title && (
              <Text size="l2" variant="muted" className="font-bold tracking-wider uppercase">
                {title}
              </Text>
            )}
            {subtitle && (
              <Text size="l1" variant="muted" className="mt-0.5 leading-relaxed">
                {subtitle}
              </Text>
            )}
          </View>
          {headerRight}
        </View>
      )}
      {children}
    </View>
  );
};
