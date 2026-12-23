import React from 'react';
import { View } from 'react-native';
import { cn } from '@/utils/cn';

const SKELETON_ROWS = [0, 1, 2, 3, 4, 5, 6, 7];

export const GroupListSkeleton: React.FC = () => {
  return (
    <View className="bg-card flex-1">
      {SKELETON_ROWS.map((row, idx) => (
        <View key={row} className="flex-row items-center px-4">
          <View className="mr-3.5 shrink-0 py-3">
            <View className="bg-muted h-12 w-12 rounded-full" />
          </View>

          <View
            className={cn(
              'flex-1 flex-row items-center justify-between gap-x-3 py-3.5',
              idx < SKELETON_ROWS.length - 1 && 'border-border/55 border-b'
            )}>
            <View className="flex-1 gap-y-2">
              <View className="bg-muted h-4 w-36 rounded-sm" />
              <View className="bg-muted h-3 w-24 rounded-sm" />
            </View>

            <View className="items-end gap-y-2">
              <View className="bg-muted h-4 w-16 rounded-sm" />
              <View className="bg-muted h-2.5 w-14 rounded-sm" />
            </View>
          </View>
        </View>
      ))}
    </View>
  );
};
