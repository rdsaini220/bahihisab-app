import React from 'react';
import { View } from 'react-native';
import { useTheme } from '@/core/hooks/useTheme';
import { AppPressable } from '@/components/ui/atoms/AppPressable';
import { Text } from '@/components/ui/atoms/Text';
import LogoSVG from '@/assets/logo/logo.svg';

interface AuthTopBarProps {
  rightButtonText?: string;
  onRightButtonPress?: () => void;
}

export const AuthTopBar: React.FC<AuthTopBarProps> = ({ rightButtonText, onRightButtonPress }) => {
  const { colors } = useTheme();

  return (
    <View className="w-full flex-row items-center justify-between bg-transparent pb-2">
      {/* Left side: Back Button or Logo */}
      <View className="bg-card border-border h-12 w-12 items-center justify-center overflow-hidden rounded-lg border">
        <LogoSVG width={26} height={26} fill={colors.primary} />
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
