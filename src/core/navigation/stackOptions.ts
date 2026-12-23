import type { NativeStackNavigationOptions } from '@react-navigation/native-stack';

/**
 * iOS-grade smooth stack navigation configuration for both Android and iOS.
 * - Hardware accelerated slide transition from right (`slide_from_right`)
 * - 280ms fluid duration matching iOS UIKit navigation
 * - Full-screen edge/swipe-back gesture enabled (`fullScreenGestureEnabled: true`)
 */
export const STACK_SCREEN_OPTIONS: NativeStackNavigationOptions = {
  headerShown: false,
  animation: 'fade',
  animationDuration: 280,
  gestureEnabled: true,
  fullScreenGestureEnabled: true,
};
