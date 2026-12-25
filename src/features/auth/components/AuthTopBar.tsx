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
      {/* Left side: Real BahiHisab Concept C Logo */}
      <View className="border-border h-12 w-12 items-center justify-center overflow-hidden rounded-2xl border bg-white p-1.5">
        <LogoSVG width={34} height={34} />
      </View>

      {/* Right side: Optional action link */}
      {rightButtonText && onRightButtonPress ? (
        <AppPressable
          onPress={onRightButtonPress}
          className="bg-card border-border rounded-full border px-5 py-2.5">
          <Text variant="default" size="p2" className="text-foreground font-bold">
            {rightButtonText}
          </Text>
        </AppPressable>
      ) : (
        <View className="w-12" />
      )}
    </View>
  );
};
