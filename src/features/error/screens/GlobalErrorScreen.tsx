import React from 'react';
import { View, Image, Pressable, StyleSheet, useColorScheme } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from '@/components/ui/atoms/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface GlobalErrorViewProps {
  title?: string;
  message?: string;
  onRetry: () => void;
  buttonLabel?: string;
  includeTopInset?: boolean;
}

export const GlobalErrorScreen: React.FC<GlobalErrorViewProps> = ({
  title = 'Oops! Something Went Wrong',
  message = "It seems something went wrong or the page you're looking for isn't available. Try again.",
  onRetry,
  buttonLabel = 'Try again later',
  includeTopInset = true,
}) => {
  // Use React Native's useColorScheme to avoid depending on ThemeProvider (safe for root crashes)
  const systemColorScheme = useColorScheme();
  const isDark = systemColorScheme === 'dark';

  // Safe area fallback in case SafeAreaProvider is not mounted (e.g., hard crash)
  let insets = { top: 40, bottom: 40 };
  try {
    const safeInsets = useSafeAreaInsets();
    if (safeInsets) insets = safeInsets;
  } catch (e) {
    // Ignore error if SafeAreaProvider is missing
  }

  // Same gradient as AuthLayout for a premium look
  const gradientColors = isDark
    ? ['rgba(0, 175, 102, 0.05)', '#181A20', '#181A20']
    : ['rgba(0, 175, 102, 0.08)', '#FFFFFF', '#FFFFFF'];

  return (
    <View className="flex-1" style={{ backgroundColor: isDark ? '#181A20' : '#FFFFFF' }}>
      <LinearGradient
        colors={gradientColors as [string, string, ...string[]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 0.5 }}
        className="absolute inset-0"
      />

      <View className="flex-1 justify-center items-center px-6" style={{ paddingBottom: insets.bottom, paddingTop: includeTopInset ? insets.top : 0 }}>
        <Image
          source={require('@/assets/images/error_robot.webp')}
          style={styles.image}
          resizeMode="contain"
        />

        <Text variant="default" size="h3" className="font-bold text-center mb-3 tracking-tight mt-4">
          {title}
        </Text>

        <Text variant="muted" size="p1" className="text-center mb-10 px-4 font-medium opacity-70">
          {message}
        </Text>

        <View className="w-full max-w-sm mt-4">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={buttonLabel}
            onPress={onRetry}
            className="min-h-13 w-full items-center justify-center rounded-2xl bg-primary px-5 active:opacity-80">
            <Text size="p1" className="text-center font-bold text-white">
              {buttonLabel}
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  image: {
    width: 250,
    height: 250,
    marginBottom: 20,
  },
});
