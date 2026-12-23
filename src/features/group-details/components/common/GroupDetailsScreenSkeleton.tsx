import React from 'react';
import { View } from 'react-native';
import { Skeleton } from '@/components/feedback/Skeleton';
import { TransactionLoadingState } from './TransactionListStates';

export const GroupDetailsScreenSkeleton = () => {
  return (
    <View className="bg-background flex-1">
      {/* Segmented Tabs Skeleton matching GroupDetailsTabs */}
      <View className="bg-card border-border/50 border-b px-4 pt-1.5 pb-2.5">
        <View className="bg-muted border-border/60 flex-row items-center gap-1 rounded-lg border p-1">
          {[1, 2, 3, 4].map((tab) => (
            <Skeleton key={tab} className="h-8 flex-1 rounded-md" />
          ))}
        </View>
      </View>

      {/* Filter Chip Bar Skeleton */}
      <View className="bg-card border-border/35 flex-row items-center gap-2 border-b px-4 py-2">
        <Skeleton className="h-7 w-12 rounded-full" />
        <Skeleton className="h-7 w-20 rounded-full" />
        <Skeleton className="h-7 w-20 rounded-full" />
        <Skeleton className="h-7 w-18 rounded-full" />
      </View>

      {/* Full-bleed Feed Skeleton */}
      <View className="bg-card flex-1 overflow-hidden">
        <TransactionLoadingState />
      </View>

      {/* Bottom Summary & Action Dock Skeleton matching GroupBottomDock */}
      <View className="bg-card border-border/50 border-t px-4 pt-3 pb-6">
        <Skeleton className="mb-2.5 h-16 w-full rounded-xl" />
        <View className="flex-row gap-2">
          <Skeleton className="h-11 flex-1 rounded-md" />
          <Skeleton className="h-11 flex-1 rounded-md" />
          <Skeleton className="h-11 flex-1 rounded-md" />
        </View>
      </View>
    </View>
  );
};
