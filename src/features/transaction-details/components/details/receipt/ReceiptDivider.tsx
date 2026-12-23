import React from 'react';
import { View } from 'react-native';
export const ReceiptDivider = () => {
  return (
    <View className="relative w-full h-6 justify-center">
      {/* Left Cutout */}
      <View className="absolute -left-3.5 w-7 h-7 rounded-full bg-primary/80 z-10" />
      {/* Right Cutout */}
      <View className="absolute -right-3.5 w-7 h-7 rounded-full bg-primary/80 z-20" />
      {/* Dashed Line (Cross-platform fix for Android/iOS) */}
      <View className="w-full h-[1px] overflow-hidden">
        <View
          className="w-full border-border/80"
          style={{
            height: 2,
            borderWidth: 1.5,
            borderStyle: 'dashed',
            borderRadius: 1, // Required for Android dashed lines
          }}
        />
      </View>
    </View>
  );
};
