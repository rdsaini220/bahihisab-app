import React from 'react';
import { View } from 'react-native';
import { cn } from '@/utils/cn';

interface PaginationDotsProps {
  slidesCount: number;
  currentIndex: number;
}

export const PaginationDots: React.FC<PaginationDotsProps> = ({ slidesCount, currentIndex }) => {
  return (
    <View className="flex-row items-center justify-center gap-2">
      {Array.from({ length: slidesCount }).map((_, index) => {
        const isActive = currentIndex === index;
        return (
          <View
            key={index}
            className={cn(
              'h-2 rounded-full',
              isActive ? 'w-7 bg-primary' : 'w-2 bg-border'
            )}
          />
        );
      })}
    </View>
  );
};
