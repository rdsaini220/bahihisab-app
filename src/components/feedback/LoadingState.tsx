import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { LoaderDots, OrbitLoader } from '../ui/atoms/OrbitLoader';
import { Text } from '../ui/atoms/Text';
import { cn } from '@/utils/cn';

interface SkeletonProps {
  className?: string;
}

const Circle = ({ className = '' }: SkeletonProps) => (
  <View className={cn('w-12 h-12 rounded-full bg-muted animate-pulse', className)} />
);

const Line = ({ className = '' }: SkeletonProps) => (
  <View className={cn('h-4 rounded bg-muted animate-pulse w-full', className)} />
);

interface ListSkeletonProps {
  count?: number;
  hasAvatar?: boolean;
  hasSubtitle?: boolean;
}

const ListRow = ({ hasAvatar = true, hasSubtitle = true }: ListSkeletonProps) => (
  <View className="flex-row items-center py-3.5 px-4 w-full">
    {hasAvatar && <Circle className="mr-3" />}
    <View className="flex-1 justify-center">
      <Line className="h-4 bg-muted rounded w-2/3 mb-2" />
      {hasSubtitle && <Line className="h-3 bg-muted rounded w-1/3" />}
    </View>
  </View>
);

const ListItems = ({ count = 5, ...props }: ListSkeletonProps) => {
  return (
    <View className="w-full">
      {Array.from({ length: count }).map((_, i) => (
        <ListRow key={i} {...props} />
      ))}
    </View>
  );
};

export const AppSkeleton = {
  Circle,
  Line,
  ListRow,
  ListItems,
};

interface LoadingStateProps {
  variant?: 'spinner' | 'skeleton' | 'list';
  title?: string;
  description?: string;
  /** Consistent vertical placement across screens. Default `'top'` keeps loader in a calm, fixed spot below headers/filters. */
  placement?: 'top' | 'center';
  /** Outer diameter of the orbital loader (default 108). */
  size?: number;
  count?: number;
  hasAvatar?: boolean;
  hasSubtitle?: boolean;
  className?: string;
}

export const LoadingState: React.FC<LoadingStateProps> = ({
  variant = 'spinner',
  title,
  description,
  placement = 'top',
  size = 108,
  count = 5,
  hasAvatar = true,
  hasSubtitle = true,
  className = '',
}) => {
  const { t } = useTranslation();
  const resolvedTitle = title === undefined ? t('loading.default') : title;
  if (variant === 'skeleton' || variant === 'list') {
    return (
      <View className={cn('w-full py-4', className)}>
        <ListItems count={count} hasAvatar={hasAvatar} hasSubtitle={hasSubtitle} />
      </View>
    );
  }

  return (
    <View
      className={cn(
        'w-full items-center px-6',
        placement === 'center' ? 'flex-1 justify-center py-8' : 'pb-12 pt-16',
        className
      )}>
      <OrbitLoader size={size} />
      {resolvedTitle ? (
        <Text size="p1" className="mt-4 text-center font-semibold tracking-tight text-foreground">
          {resolvedTitle}
        </Text>
      ) : null}
      {description ? (
        <Text size="c1" variant="muted" className="mt-1.5 max-w-[260px] text-center leading-5">
          {description}
        </Text>
      ) : null}
      <LoaderDots />
    </View>
  );
};
