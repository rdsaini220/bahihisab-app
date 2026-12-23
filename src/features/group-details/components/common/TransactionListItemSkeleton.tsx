import React from 'react';
import { View } from 'react-native';
import { Skeleton } from '@/components/feedback/Skeleton';

export const TransactionListItemSkeleton = () => {
  return (
    <View className="bg-card border-border/55 flex-row items-start border-b px-4 py-3.5">
      <Skeleton className="mt-0.5 mr-3.5 h-10 w-10 rounded-sm" />

      <View className="flex-1 gap-y-2">
        <View className="flex-row items-center justify-between">
          <Skeleton className="h-4 w-3/5 rounded-full" />
          <Skeleton className="h-4 w-16 rounded-full" />
        </View>
        <View className="flex-row items-center justify-between">
          <Skeleton className="h-3 w-2/5 rounded-full" />
          <Skeleton className="h-3 w-20 rounded-full" />
        </View>
        <Skeleton className="h-2.5 w-32 rounded-full" />
      </View>
    </View>
  );
};
