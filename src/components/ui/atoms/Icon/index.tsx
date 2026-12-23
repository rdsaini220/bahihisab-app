import React, { ComponentProps } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/core/theme/colors';
import { cn } from '@/utils/cn';


interface IconProps {
  name: ComponentProps<typeof Ionicons>['name'];
  size?: number;
  color?: string;
  className?: string;
  containerClassName?: string;
}

export const Icon: React.FC<IconProps> = ({
  name,
  size = 24,
  color = colors.gray[600],
  className = '',
  containerClassName = '',
}) => {
  return (
    <View className={cn('justify-center items-center', containerClassName)}>
      <Ionicons
        name={name}
        size={size}
        color={color}
        className={className}
      />
    </View>
  );
};
