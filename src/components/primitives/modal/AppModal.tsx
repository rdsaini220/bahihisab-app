import React from 'react';
import { Modal, View, StyleSheet, TouchableOpacity, TouchableWithoutFeedback } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BlurView, type BlurViewProps } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/core/hooks/useTheme';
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
  const { isDark } = useTheme();
  const insets = useSafeAreaInsets();

  let positionClass = 'justify-center';
  let paddingStyle = {};

  if (position === 'top') {
    positionClass = 'justify-start';
    paddingStyle = { paddingTop: Math.max(insets.top, 16) + 64 };
  } else if (position === 'bottom') {
    positionClass = 'justify-end';
    paddingStyle = { paddingBottom: Math.max(insets.bottom, 16) + (bottomOffset ?? 0) };
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={dismissible ? onClose : undefined}>
      <View className={cn('flex-1 items-center px-4', positionClass)} style={paddingStyle}>
        {/* iOS style Blur Backdrop */}
        <BlurView
          intensity={blurIntensity}
          tint="dark"
          experimentalBlurMethod={androidBlurMethod}
          style={StyleSheet.absoluteFill}
        />
        {/* Soft dimming overlay that handles backdrop dismissal */}
        <TouchableOpacity
          activeOpacity={1}
          onPress={dismissible ? onClose : undefined}
          style={[
            StyleSheet.absoluteFill,
            !backdropClassName && {
              backgroundColor: isDark ? 'rgba(0, 0, 0, 0.78)' : 'rgba(0, 0, 0, 0.55)',
            },
          ]}
          className={backdropClassName}
        />

        <TouchableWithoutFeedback>
          <View
            className={cn(
              'bg-card border-border/70 relative w-full rounded-2xl p-5 shadow-lg',
              isDark && 'border',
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
