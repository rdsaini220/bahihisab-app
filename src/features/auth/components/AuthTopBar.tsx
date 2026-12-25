import React from 'react';
import { View } from 'react-native';
import { AppPressable } from '@/components/ui/atoms/AppPressable';
import { Text } from '@/components/ui/atoms/Text';
import LogoSVG from '@/assets/logo/logo.svg';

interface AuthTopBarProps {
  rightButtonText?: string;
  onRightButtonPress?: () => void;
}

export const AuthTopBar: React.FC<AuthTopBarProps> = ({ rightButtonText, onRightButtonPress }) => {
  return (
    <View className="w-full flex-row items-center justify-between bg-transparent pb-2">
      {/* Left side: Theme-aware BahiHisab Concept C Logo */}
      <View className="h-12 w-12 items-center justify-center overflow-hidden rounded-2xl border border-border bg-card p-1.5">
        <LogoSVG width={34} height={34} />
      </View>

      {/* Right side: Optional action link */}
      {rightButtonText && onRightButtonPress ? (
        <AppPressable
          onPress={onRightButtonPress}
          className="rounded-full border border-border bg-card px-5 py-2.5">
          <Text variant="default" size="p2" className="font-bold text-foreground">
            {rightButtonText}
          </Text>
        </AppPressable>
      ) : (
        <View className="w-12" />
      )}
    </View>
  );
};
