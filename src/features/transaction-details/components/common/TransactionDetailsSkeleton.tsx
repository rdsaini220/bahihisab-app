import React from 'react';
import { View } from 'react-native';

export const TransactionDetailsSkeleton = () => {
  return (
    <View className="flex-1 bg-background">
      {/* Header Skeleton */}
      <View className="h-14 px-4 flex-row items-center justify-between border-b border-border/30">
        <View className="w-8 h-8 rounded-full bg-card" />
        <View className="w-8 h-8 rounded-full bg-card" />
      </View>

      <View className="p-4 gap-y-4">
        {/* Hero Card Skeleton */}
        <View className="bg-card rounded-lg p-6 border border-border/30">
          <View className="flex-row justify-between mb-4">
            <View className="w-20 h-6 bg-muted/30 rounded-full" />
            <View className="w-16 h-6 bg-muted/30 rounded-full" />
          </View>
          <View className="w-3/4 h-5 bg-muted/30 rounded-md mb-2" />
          <View className="w-1/2 h-10 bg-muted/30 rounded-md mb-4" />
          <View className="w-24 h-4 bg-muted/30 rounded-md" />
        </View>

        {/* Details Card Skeleton */}
        <View className="bg-card rounded-lg p-5 border border-border/30">
          <View className="w-20 h-4 bg-muted/30 rounded-md mb-4" />
          {[1, 2, 3, 4].map((i) => (
            <View key={i} className="flex-row items-center justify-between py-3 border-b border-border/20">
              <View className="flex-row items-center gap-x-3">
                <View className="w-8 h-8 rounded-xl bg-muted/30" />
                <View className="w-24 h-4 bg-muted/30 rounded-md" />
              </View>
              <View className="w-20 h-4 bg-muted/30 rounded-md" />
            </View>
          ))}
        </View>
      </View>
    </View>
  );
};
