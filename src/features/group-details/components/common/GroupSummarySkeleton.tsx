import React from 'react';
import { View } from 'react-native';

export const GroupSummarySkeleton = () => {
  return (
    <View className="border-border/40 bg-card mx-3 mb-4 animate-pulse rounded-2xl border p-5">
      {/* Header Skeleton */}
      <View className="mb-4 flex-row items-center justify-between">
        <View className="flex-1 gap-y-1.5">
          <View className="bg-muted-foreground/20 h-2.5 w-24 rounded-full" />
          <View className="bg-muted-foreground/20 h-4 w-36 rounded-full" />
        </View>
        <View className="bg-muted-foreground/20 h-10 w-10 rounded-2xl" />
      </View>

      {/* Balance Display Skeleton */}
      <View className="mb-5 gap-y-1.5">
        <View className="bg-muted-foreground/15 h-2.5 w-20 rounded-full" />
        <View className="bg-muted-foreground/15 h-10 w-44 rounded-full" />
      </View>

      {/* Stats Grid Skeleton */}
      <View className="border-border/40 flex-row gap-3 border-t pt-4">
        <MiniStatSkeleton />
        <MiniStatSkeleton />
      </View>
    </View>
  );
};

const MiniStatSkeleton = () => (
  <View className="bg-muted/30 border-border/10 flex-1 flex-row items-center rounded-2xl border p-3">
    <View className="bg-muted-foreground/15 mr-3 h-9 w-9 rounded-xl" />
    <View className="flex-1 gap-y-1.5">
      <View className="bg-muted-foreground/15 h-2 w-10 rounded-full" />
      <View className="bg-muted-foreground/15 h-3 w-16 rounded-full" />
    </View>
  </View>
);
