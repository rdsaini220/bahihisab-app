import React from 'react';
import { View } from 'react-native';
import { Text } from '@/components/ui/atoms/Text';

interface SectionCardProps {
  children: React.ReactNode;
  title: string;
  badge?: React.ReactNode;
}

export const SectionCard = ({ children, title, badge }: SectionCardProps) => {
  return (
    <View className="mx-4 mt-4 bg-card rounded-lg px-5 py-2 border border-border/30">
      <View className="flex-row items-center pt-3 pb-1 justify-between">
        <Text size="l2" className="text-muted-foreground font-black uppercase tracking-widest">
          {title}
        </Text>
        {badge}
      </View>
      {children}
    </View>
  );
};
