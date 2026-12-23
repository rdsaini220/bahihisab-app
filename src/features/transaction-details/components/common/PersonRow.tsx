import React from 'react';
import { View } from 'react-native';
import { Text } from '@/components/ui/atoms/Text';
import { Image } from 'expo-image';

interface PersonRowProps {
  name: string;
  image: string | null;
  primaryLabel: string;
  secondaryLabel?: string;
}

export const PersonRow = ({ name, image, primaryLabel, secondaryLabel }: PersonRowProps) => {
  return (
    <View className="flex-row items-center justify-between py-3 border-b border-border/20">
      <View className="flex-row items-center flex-1 gap-x-3">
        <View className="w-10 h-10 rounded-full bg-primary/10 overflow-hidden items-center justify-center">
          {image ? (
            <Image source={{ uri: image }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
          ) : (
            <Text className="text-primary font-bold">{name.charAt(0).toUpperCase()}</Text>
          )}
        </View>
        <View>
          <Text size="p2" className="font-semibold text-foreground">
            {name}
          </Text>
          {secondaryLabel && (
            <Text size="l2" className="text-muted-foreground font-medium mt-0.5">
              {secondaryLabel}
            </Text>
          )}
        </View>
      </View>
      <Text size="p2" className="font-black text-foreground">
        {primaryLabel}
      </Text>
    </View>
  );
};
