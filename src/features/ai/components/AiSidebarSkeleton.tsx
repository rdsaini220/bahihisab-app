import React, { memo } from 'react';
import { View } from 'react-native';

export const AiSidebarSkeleton = () => {
  return (
    <View className="flex-1">
      {Array.from({ length: 6 }).map((_, i) => (
        <View
          key={i}
          className="flex-row items-center justify-between p-3.5 mb-2 rounded-lg border border-border/40 bg-card"
        >
          <View className="flex-row items-center flex-1 pr-2">
            <View className="w-3.5 h-3.5 rounded-full bg-muted animate-pulse mr-2" />
            <View className="bg-muted animate-pulse w-3/4 h-3.5 rounded-md" />
          </View>
        </View>
      ))}
    </View>
  );
};

export default memo(AiSidebarSkeleton);
