import React, { memo } from 'react';
import { View } from 'react-native';
import { Text } from '@/components/ui/atoms/Text';
import { cn } from '@/utils/cn';

export interface MetricTileItem {
  key?: string;
  label: string;
  value: string;
  subtitle?: string;
  dotClassName?: string;
  valueClassName?: string;
}

export interface MetricTileGridProps {
  items: readonly MetricTileItem[];
  columns?: 2 | 3;
  className?: string;
  tileClassName?: string;
}

/**
 * Reusable 2-column or 3-column summary stat grid using theme tokens.
 */
const MetricTileGridComponent: React.FC<MetricTileGridProps> = ({
  items,
  columns = 2,
  className,
  tileClassName,
}) => {
  const widthClass = columns === 3 ? 'w-[31.5%]' : 'w-[48.5%]';

  return (
    <View className={cn('flex-row flex-wrap justify-between gap-y-2.5', className)}>
      {items.map((item, idx) => (
        <View
          key={item.key || `${item.label}-${idx}`}
          className={cn(
            widthClass,
            'bg-muted/50 border-border/40 rounded-xl border px-3 py-2.5',
            tileClassName
          )}>
          <View className="mb-1 flex-row items-center">
            {item.dotClassName && (
              <View className={cn('mr-1.5 h-2 w-2 rounded-full', item.dotClassName)} />
            )}
            <Text variant="muted" size="l2" numberOfLines={1} className="flex-1 text-[11px]">
              {item.label}
            </Text>
          </View>
          <Text
            variant="default"
            size="p1"
            numberOfLines={1}
            className={cn('text-foreground font-extrabold', item.valueClassName)}>
            {item.value}
          </Text>
          {item.subtitle && (
            <Text variant="muted" size="l2" numberOfLines={1} className="mt-0.5 text-[10px]">
              {item.subtitle}
            </Text>
          )}
        </View>
      ))}
    </View>
  );
};

export const MetricTileGrid = memo(MetricTileGridComponent);
