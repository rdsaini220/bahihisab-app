import React from 'react';
import { Modal, Platform, View, StyleSheet, TouchableOpacity, TouchableWithoutFeedback } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BlurView, type BlurViewProps } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/core/hooks/useTheme';
import { useKeyboardHeight } from '@/core/hooks/useKeyboardHeight';
import { Text } from '../../ui/atoms/Text';
import { colors } from '@/core/theme/colors';
import { cn } from '@/utils/cn';

interface AppModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
  hideHeader?: boolean;
  hideCloseButton?: boolean;
  position?: 'top' | 'center' | 'bottom';
  dismissible?: boolean;
  bottomOffset?: number;
  backdropClassName?: string;
  blurIntensity?: number;
  androidBlurMethod?: BlurViewProps['experimentalBlurMethod'];
}

export const AppModal: React.FC<AppModalProps> = ({
  visible,
  onClose,
  title,
  children,
  className = '',
  contentClassName = '',
  hideHeader = false,
  hideCloseButton = false,
  position = 'center',
  dismissible = true,
  bottomOffset,
  backdropClassName,
  blurIntensity = 50,
  androidBlurMethod,
}) => {
  const { isDark, colors: themeColors } = useTheme();
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();
  const androidKbPad = Platform.OS === 'android' ? keyboardHeight : 0;

  let positionClass = 'justify-center';
  let paddingStyle = {};

  if (position === 'top') {
    positionClass = 'justify-start';
    paddingStyle = { paddingTop: Math.max(insets.top, 16) + 64 };
  } else if (position === 'bottom') {
    positionClass = 'justify-end';
    paddingStyle = {
      paddingBottom: androidKbPad > 0 ? androidKbPad + 12 : Math.max(insets.bottom, 16) + (bottomOffset ?? 0),
    };
  } else if (androidKbPad > 0) {
    paddingStyle = { paddingBottom: androidKbPad };
  }

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="fade"
      onRequestClose={dismissible ? onClose : undefined}>
      <View className={cn('flex-1 items-center px-4', positionClass)} style={paddingStyle}>
        {/* iOS blur backdrop; Android uses crisp translucent scrim to avoid blank/flickering BlurView in <Modal> */}
        {Platform.OS === 'ios' ? (
          <BlurView
            intensity={blurIntensity}
            tint="dark"
            experimentalBlurMethod={androidBlurMethod}
            style={StyleSheet.absoluteFill}
          />
        ) : null}
        {/* Soft dimming overlay that handles backdrop dismissal */}
        <TouchableOpacity
          activeOpacity={1}
          onPress={dismissible ? onClose : undefined}
          style={[
            StyleSheet.absoluteFill,
            !backdropClassName && {
              backgroundColor: isDark ? 'rgba(0, 0, 0, 0.78)' : 'rgba(0, 0, 0, 0.58)',
            },
          ]}
          className={backdropClassName}
        />

        <TouchableWithoutFeedback>
          <View
            style={{
              backgroundColor: themeColors.card,
              borderColor: isDark ? themeColors.border : 'rgba(15, 23, 42, 0.08)',
              borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
            }}
            className={cn(
              'relative w-full max-w-sm rounded-2xl p-5 shadow-lg',
              className
            )}>
            {/* Header Area */}
            {!hideHeader && (
              <View className="mb-4 w-full flex-row items-center justify-between">
                <Text size="s2" className="text-foreground font-bold">
                  {title || 'Modal'}
                </Text>
                {!hideCloseButton && (
                  <TouchableOpacity
                    onPress={onClose}
                    className="bg-muted h-8 w-8 items-center justify-center rounded-full active:opacity-75">
                    <Ionicons
                      name="close"
                      size={18}
                      color={isDark ? colors.dark.mutedForeground : colors.gray[600]}
                    />
                  </TouchableOpacity>
                )}
              </View>
            )}

            {/* Inner Content */}
            <View className={cn('w-full', contentClassName)}>{children}</View>
          </View>
        </TouchableWithoutFeedback>
      </View>
    </Modal>
  );
};
