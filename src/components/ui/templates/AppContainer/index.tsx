import React from 'react';
import { View, ViewProps } from 'react-native';
import { SAFE_AREA_CONFIG } from '@/core/constants/layout';
import { cn } from '@/utils/cn';

interface AppContainerProps extends ViewProps {
  children?: React.ReactNode;
}

/**
 * A layout container that provides consistent horizontal padding across the app.
 * Controlled centrally via SAFE_AREA_CONFIG.SCREEN_PADDING_HORIZONTAL.
 */
export const AppContainer: React.FC<AppContainerProps> = ({ children, className, style, ...props }) => {
  return (
    <View
      style={[{ paddingHorizontal: SAFE_AREA_CONFIG.SCREEN_PADDING_HORIZONTAL }, style]}
      className={cn('w-full', className)}
      {...props}
    >
      {children}
    </View>
  );
};
