import React from 'react';
import { View } from 'react-native';

export const SelectionListSkeleton: React.FC = () => {
  return (
    <View className="w-full">
      <View className="bg-muted animate-pulse w-24 h-3.5 rounded-md mb-4 ml-1 mt-3" />
      {Array.from({ length: 5 }).map((_, i) => (
        <View
          key={i}
          className="p-4 bg-card rounded-lg mb-3 flex-row justify-between items-center"
        >
          <View className="flex-row items-center flex-1 mr-3">
            <View className="w-10 h-10 rounded-full bg-muted animate-pulse" />
            <View className="flex-1 ml-3.5">
              <View className="bg-muted animate-pulse w-36 h-4 rounded-md" />
              <View className="bg-muted animate-pulse w-24 h-3 rounded-md mt-2" />
            </View>
          </View>
          <View className="w-6 h-6 rounded-full bg-muted animate-pulse" />
        </View>
      ))}
    </View>
  );
};

