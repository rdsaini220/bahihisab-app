import React, { memo } from 'react';
import { View } from 'react-native';

// Mirrors AnalyticsSkeleton layout but for group 2-bar chart
const ReportSkeleton = () => {
  return (
    <View className="pb-6">
      {/* Summary Card Skeleton */}
      <View className="bg-card border border-border rounded-lg p-4 mb-5">
        <View className="flex-row justify-between items-center mb-4">
          <View className="bg-muted animate-pulse w-8 h-8 rounded-full" />
          <View className="bg-muted animate-pulse w-28 h-8 rounded-full" />
        </View>
        <View className="border-b border-border/40 pb-4 mb-3">
          <View className="bg-muted animate-pulse w-36 h-3 rounded-full mb-2" />
          <View className="bg-muted animate-pulse w-52 h-9 rounded-xl" />
        </View>
        <View className="flex-row">
          {[1, 2, 3].map((i) => (
            <View key={i} className="flex-1 px-2">
              <View className="bg-muted animate-pulse w-16 h-2.5 rounded-full mb-1.5" />
              <View className="bg-muted animate-pulse w-20 h-5 rounded-lg" />
            </View>
          ))}
        </View>
      </View>

      {/* Chart Skeleton */}
      <View className="w-full bg-card rounded-lg border border-border py-8 px-4 h-60 justify-end mb-5">
        <View className="flex-row items-end justify-between px-2">
          {[1, 2, 3].map((i) => (
            <View key={i} className="items-center">
              <View className="flex-row items-end justify-center">
                <View className="bg-muted/60 animate-pulse w-4 h-24 rounded-full mr-2" />
                <View className="bg-muted/40 animate-pulse w-4 h-16 rounded-full" />
              </View>
              <View className="bg-muted animate-pulse w-8 h-2 rounded-full mt-2" />
            </View>
          ))}
        </View>
      </View>

      {/* Category Breakdown Skeleton */}
      <View className="pt-2">
        <View className="bg-muted animate-pulse w-44 h-5 rounded-full mb-4" />
        {[1, 2, 3, 4].map((i) => (
          <View key={i} className="flex-row items-center bg-card border border-border rounded-lg px-4 py-3.5 mb-2">
            <View className="w-9 h-9 rounded-full bg-muted animate-pulse mr-3" />
            <View className="flex-1">
              <View className="bg-muted animate-pulse w-28 h-3 rounded-full mb-1.5" />
              <View className="bg-muted animate-pulse w-16 h-2.5 rounded-full" />
            </View>
            <View className="items-end">
              <View className="bg-muted animate-pulse w-20 h-3.5 rounded-full mb-1" />
              <View className="bg-muted animate-pulse w-14 h-2.5 rounded-full" />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
};

export default memo(ReportSkeleton);
