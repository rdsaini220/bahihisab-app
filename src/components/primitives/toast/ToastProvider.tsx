import React from 'react';
import { View, ActivityIndicator, TouchableOpacity, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast, { ToastConfig, ToastConfigParams } from 'react-native-toast-message';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/core/hooks/useTheme';
import { Text } from '@/components/ui/atoms/Text';
import { cn } from '@/utils/cn';

interface CustomToastProps {
  type: 'success' | 'error' | 'info' | 'warning' | 'loading';
  text1?: string;
  text2?: string;
  onPress?: () => void;
  onHide?: () => void;
}

const CustomToast: React.FC<CustomToastProps> = ({ type, text1, text2, onPress, onHide }) => {
  const { isDark, colors } = useTheme();
  const { width: screenWidth } = useWindowDimensions();

  const getIconConfig = () => {
    switch (type) {
      case 'success':
        return { icon: 'checkmark' as const, bg: colors.success, color: colors.white };
      case 'error':
        return { icon: 'alert' as const, bg: colors.error, color: colors.white };
      case 'warning':
        return { icon: 'warning' as const, bg: colors.warning, color: colors.white };
      case 'info':
        return { icon: 'information' as const, bg: colors.info, color: colors.white };
      default:
        return null;
    }
  };

  const iconConfig = getIconConfig();

  const handleDismiss = () => {
    if (onHide) {
      onHide();
    }
    Toast.hide();
  };

  return (
    <View
      style={{
        width: screenWidth * 0.92,
        maxWidth: 400,
        shadowColor: isDark ? colors.black : colors.gray[600],
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: isDark ? 0.4 : 0.12,
        shadowRadius: 16,
        elevation: 8,
      }}
      className="flex-row items-center rounded-lg p-3.5 px-4 border border-border/60 bg-card"
    >
      {/* Left side: Icon badge */}
      <View className="mr-3.5 shrink-0">
        {type === 'loading' ? (
          <View className="h-8 w-8 items-center justify-center">
            <ActivityIndicator size="small" color={colors.primary} />
          </View>
        ) : iconConfig ? (
          <View
            style={{ backgroundColor: iconConfig.bg }}
            className="h-8 w-8 items-center justify-center rounded-full"
          >
            <Ionicons name={iconConfig.icon} size={16} color={iconConfig.color} />
          </View>
        ) : null}
      </View>

      {/* Center: Texts (touchable if onPress callback is provided) */}
      <TouchableOpacity
        activeOpacity={onPress ? 0.7 : 1}
        onPress={onPress}
        disabled={!onPress}
        className="mr-2 flex-1"
      >
        {text1 ? (
          <Text
            className={cn(
              'mb-0.5 text-sm tracking-tight text-foreground',
              text2 ? 'font-bold' : 'font-medium'
            )}
          >
            {text1}
          </Text>
        ) : null}
        {text2 ? (
          <Text className="text-[10px] leading-[1.3] font-medium text-muted-foreground">
            {text2}
          </Text>
        ) : null}
      </TouchableOpacity>

      {/* Right side: Close button (hidden on loading) */}
      {type !== 'loading' ? (
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={handleDismiss}
          accessibilityRole="button"
          accessibilityLabel="Dismiss"
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          className="ml-1 h-7 w-7 items-center justify-center rounded-full bg-muted active:opacity-70 shrink-0"
        >
          <Ionicons
            name="close"
            size={14}
            color={isDark ? colors.gray[400] : colors.gray[600]}
          />
        </TouchableOpacity>
      ) : null}
    </View>
  );
};

const toastConfig: ToastConfig = {
  copy_toast: ({ text1 }: ToastConfigParams<any>) => (
    <View className="items-center justify-center self-center rounded-full bg-foreground px-4 py-2 shadow-sm">
      <Text className="text-xs font-medium text-background">{text1}</Text>
    </View>
  ),
  success: ({ text1, text2, onPress, hide }: ToastConfigParams<any>) => (
    <CustomToast type="success" text1={text1} text2={text2} onPress={onPress} onHide={hide} />
  ),
  error: ({ text1, text2, onPress, hide }: ToastConfigParams<any>) => (
    <CustomToast type="error" text1={text1} text2={text2} onPress={onPress} onHide={hide} />
  ),
  info: ({ text1, text2, onPress, hide }: ToastConfigParams<any>) => (
    <CustomToast type="info" text1={text1} text2={text2} onPress={onPress} onHide={hide} />
  ),
  warning: ({ text1, text2, onPress, hide }: ToastConfigParams<any>) => (
    <CustomToast type="warning" text1={text1} text2={text2} onPress={onPress} onHide={hide} />
  ),
  loading: ({ text1, text2, onPress, hide }: ToastConfigParams<any>) => (
    <CustomToast type="loading" text1={text1} text2={text2} onPress={onPress} onHide={hide} />
  ),
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const insets = useSafeAreaInsets();

  return (
    <>
      {children}
      <Toast config={toastConfig} topOffset={insets.top + 10} />
    </>
  );
};
