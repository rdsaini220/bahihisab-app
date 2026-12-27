import React from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useKeyboardHeight } from '@/core/hooks/useKeyboardHeight';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';

interface KeyboardSheetProps {
  visible?: boolean;
  onClose: () => void;
  /** Render directly inside an Expo Router transparentModal screen instead of a RN <Modal>. */
  asOverlay?: boolean;
  /** Optional header rendered above the scrollable body (stays pinned). */
  header?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Global keyboard-safe Bottom Sheet used across modals & overlay routes.
 * Lifts smoothly above the soft keyboard on BOTH iOS and Android (even inside
 * native Android <Modal> windows) and keeps inputs + CTAs scrollable.
 */
export const KeyboardSheet: React.FC<KeyboardSheetProps> = ({
  visible = true,
  onClose,
  asOverlay = false,
  header,
  children,
}) => {
  const { isDark, colors } = useTheme();
  const { footerBottomPadding } = useSafeAreaPadding();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const keyboardHeight = useKeyboardHeight();

  const isAndroid = Platform.OS === 'android';
  const effectiveKeyboardPad = isAndroid ? keyboardHeight : 0;
  const availableHeight = Math.max(260, windowHeight - effectiveKeyboardPad - insets.top - 24);
  const maxSheetHeight = keyboardHeight > 0 ? availableHeight : Math.round(windowHeight * 0.88);
  const bottomPad = keyboardHeight > 0 ? 14 : Math.max(footerBottomPadding, 20);

  const handleBackdropPress = () => {
    Keyboard.dismiss();
    onClose();
  };

  const innerContent = (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{
        flex: 1,
        justifyContent: 'flex-end',
        backgroundColor: isDark ? 'rgba(0,0,0,0.78)' : 'rgba(0,0,0,0.55)',
        paddingBottom: effectiveKeyboardPad,
      }}>
      <Pressable className="flex-1" onPress={handleBackdropPress} />
      <View
        style={{
          maxHeight: maxSheetHeight,
          paddingBottom: bottomPad,
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          borderTopWidth: 1,
        }}
        className="rounded-t-3xl px-5 pt-3.5">
        <View className="mx-auto mb-3 h-1 w-10 rounded-full bg-border" />
        {header}
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          bounces={false}>
          {children}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );

  if (asOverlay) {
    return innerContent;
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={handleBackdropPress}>
      {innerContent}
    </Modal>
  );
};
