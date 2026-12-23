import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Text } from '@/components/ui/atoms/Text';
import { cn } from '@/utils/cn';

interface MethodTabsProps<T extends string> {
  methods: readonly T[];
  activeMethod: T;
  onChange: (method: T) => void;
  isSingleMember: boolean;
}

export const MethodTabs = <T extends string>({
  methods,
  activeMethod,
  onChange,
  isSingleMember,
}: MethodTabsProps<T>) => {
  return (
    <View className="flex-row bg-muted rounded-2xl p-1 mb-4">
      {methods.map((method) => {
        const isActive = activeMethod === method;
        return (
          <TouchableOpacity
            key={method}
            disabled={isSingleMember}
            onPress={() => onChange(method)}
            className={cn(
              'flex-1 py-3 items-center rounded-xl will-change-variable',
              isActive ? 'bg-background ' : ''
            )}
          >
            <Text variant="default" size="p2" className={`font-bold text-[11px] uppercase ${isActive ? 'text-foreground' : 'text-muted-foreground'}`}>
              {method === 'PERCENTAGE' ? '%' : method}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};
