import React from 'react';
import { View } from 'react-native';
import { Text } from '@/components/ui/atoms/Text';
import { Ionicons } from '@expo/vector-icons';

interface InfoRowProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
}

export const InfoRow = ({ icon, label, value }: InfoRowProps) => {
  return (
    <View className="flex-row items-center justify-between py-3 border-b border-border/30">
      <View className="flex-row items-center gap-x-3">
        <View className="w-8 h-8 rounded-xl bg-muted/30 items-center justify-center">
          <Ionicons name={icon} size={16} className="text-muted-foreground" />
        </View>
        <Text size="p2" className="font-medium text-muted-foreground">
          {label}
        </Text>
      </View>
      <Text size="p2" className="font-bold text-foreground text-right flex-1 ml-4" numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
};
