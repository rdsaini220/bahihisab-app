import React from 'react';
import { View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useTheme } from '@/core/hooks/useTheme';
import { cn } from '@/utils/cn';

interface AuthLayoutProps {
  children: React.ReactNode;
  header?: React.ReactNode;
  className?: string;
}

export const AuthLayout: React.FC<AuthLayoutProps> = ({ children, header, className }) => {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { colors, isDark } = useTheme();

  // Dynamic light/dark gradients using theme tokens
  const gradientColors = isDark
    ? [colors.primary + '0D', colors.dark.background, colors.dark.background]
    : [colors.primary + '14', colors.background, colors.background];

  const paddingTop = header ? insets.top + 1 : insets.top + 8;

  return (
    <View className="bg-background flex-1">
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {/* Decorative gradient overlay */}
      <LinearGradient
        colors={gradientColors as [string, string, ...string[]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 0.5 }}
        className="absolute inset-0"
      />

      {/* Fixed Header */}
      {header && (
        <View
          style={{
            paddingTop: insets.top + 1,
            paddingHorizontal: 24,
            zIndex: 10,
          }}
          className="bg-transparent">
          {header}
        </View>
      )}

      <KeyboardAwareScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1 }}
        bounces={false}
        className="flex-1"
        bottomOffset={30} // Smooth extra space above the keyboard
      >
        <View
          className={cn('flex-1 px-8', className)}
          style={{
            minHeight: height - (header ? insets.top + 70 : insets.top) - insets.bottom,
            paddingTop: header ? 16 : paddingTop,
            paddingBottom: Math.max(insets.bottom, 16) + 16,
          }}>
          {children}
        </View>
      </KeyboardAwareScrollView>
    </View>
  );
};
