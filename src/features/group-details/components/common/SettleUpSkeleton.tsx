import React, { memo } from 'react';
import { View, ScrollView } from 'react-native';

const SettleUpSkeleton = () => {
  return (
    <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
      <View className="p-4 gap-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <View
            key={i}
            className="flex-row items-center justify-between p-4 rounded-lg border border-border/40 bg-card"
          >
            <View className="flex-row items-center flex-1 mr-3">
              {/* Selector indicator Skeleton */}
              <View className="w-5 h-5 rounded-full bg-muted animate-pulse mr-3" />
              
              {/* Avatar Skeleton */}
              <View className="w-10 h-10 rounded-full bg-muted animate-pulse" />

              {/* Name Skeleton */}
              <View className="flex-1 ml-3">
                <View className="h-4 w-24 rounded bg-muted animate-pulse" />
              </View>
            </View>

            {/* Amount Skeleton */}
            <View className="items-end gap-y-2">
              <View className="h-5 w-16 rounded bg-muted animate-pulse" />
              <View className="h-3 w-12 rounded bg-muted animate-pulse" />
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
};

export default memo(SettleUpSkeleton);
