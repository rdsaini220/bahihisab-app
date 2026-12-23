import React, { memo } from 'react';
import { View } from 'react-native';

const AiChatSkeleton = () => {
  return (
    <View className="flex-1 py-4 gap-y-6">
      {/* ── 1. Bot Bubble (Left) ── */}
      <View className="w-full items-start">
        <View className="flex-row items-start gap-2 max-w-[85%]">
          {/* Avatar Skeleton */}
          <View className="w-8 h-8 rounded-full bg-muted animate-pulse shrink-0 mt-0.5" />
          {/* Text Bubble Skeleton */}
          <View className="flex-1 bg-muted rounded-xl p-3.5 gap-y-2.5 min-w-[200px]">
            <View className="bg-muted-foreground/15 h-3.5 w-full rounded animate-pulse" />
            <View className="bg-muted-foreground/15 h-3.5 w-5/6 rounded animate-pulse" />
            <View className="bg-muted-foreground/15 h-3.5 w-2/3 rounded animate-pulse" />
          </View>
        </View>
      </View>

      {/* ── 2. User Bubble (Right) ── */}
      <View className="w-full items-end">
        <View className="flex-row items-start gap-2 max-w-[85%] flex-row-reverse">
          {/* Avatar Skeleton */}
          <View className="w-8 h-8 rounded-full bg-primary/10 animate-pulse shrink-0 mt-0.5" />
          {/* Text Bubble Skeleton */}
          <View className="flex-1 bg-primary/10 rounded-xl p-3.5 gap-y-2 min-w-[150px]">
            <View className="bg-primary/20 h-3.5 w-full rounded animate-pulse" />
            <View className="bg-primary/20 h-3.5 w-3/4 rounded animate-pulse" />
          </View>
        </View>
      </View>

      {/* ── 3. Bot Bubble with Widget (Left) ── */}
      <View className="w-full items-start">
        <View className="flex-row items-start gap-2 max-w-[85%]">
          {/* Avatar Skeleton */}
          <View className="w-8 h-8 rounded-full bg-muted animate-pulse shrink-0 mt-0.5" />
          {/* Text Bubble & Widget Skeleton */}
          <View className="flex-1 min-w-[240px]">
            <View className="bg-muted rounded-xl p-3.5 gap-y-2 mb-3">
              <View className="bg-muted-foreground/15 h-3.5 w-full rounded animate-pulse" />
              <View className="bg-muted-foreground/15 h-3.5 w-1/2 rounded animate-pulse" />
            </View>
            {/* Widget Skeleton (e.g. Card Widget) */}
            <View className="bg-muted rounded-xl p-4 gap-y-4 border border-border/40">
              <View className="flex-row justify-between items-center">
                <View className="gap-y-1.5">
                  <View className="bg-muted-foreground/15 h-2.5 w-16 rounded animate-pulse" />
                  <View className="bg-muted-foreground/15 h-4 w-28 rounded animate-pulse" />
                </View>
                <View className="bg-muted-foreground/15 w-8 h-8 rounded-lg animate-pulse" />
              </View>
              <View className="gap-y-1.5">
                <View className="bg-muted-foreground/15 h-2.5 w-20 rounded animate-pulse" />
                <View className="bg-muted-foreground/15 h-5 w-32 rounded animate-pulse" />
              </View>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
};

export default memo(AiChatSkeleton);
