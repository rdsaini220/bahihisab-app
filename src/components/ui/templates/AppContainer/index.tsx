import React from 'react';
import { View, ViewProps } from 'react-native';
import { SAFE_AREA_CONFIG } from '@/core/constants/layout';
import { cn } from '@/utils/cn';

interface AppContainerProps extends ViewProps {
  children?: React.ReactNode;
  /** Optional centered max-width (e.g. 480 for auth/OTP, 640 for forms) for clean tablet support. */
  maxWidth?: number;
}

/**
 * Universal horizontal layout container.
 * Controlled centrally via SAFE_AREA_CONFIG.SCREEN_PADDING_HORIZONTAL and supports tablet centering.
 */
export const AppContainer: React.FC<AppContainerProps> = ({
  children,
  className,
  style,
  maxWidth,
  ...props
}) => {
  return (
    <View
      style={[
        { paddingHorizontal: SAFE_AREA_CONFIG.SCREEN_PADDING_HORIZONTAL },
        maxWidth ? { maxWidth, alignSelf: 'center' } : undefined,
        style,
      ]}
      className={cn('w-full', className)}
      {...props}>
      {children}
    </View>
  );
};
