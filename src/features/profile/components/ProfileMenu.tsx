import React from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { MenuRow } from '@/components/ui/molecules/MenuRow';
import { Text } from '@/components/ui/atoms/Text';

interface MenuItemProps {
  label: string;
  subLabel?: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  trailing?: React.ReactNode;
  onPress?: () => void;
  destructive?: boolean;
}

interface ProfileMenuSectionProps {
  title?: string;
  items: MenuItemProps[];
}

export const ProfileMenuSection: React.FC<ProfileMenuSectionProps> = ({ title, items }) => (
  <View className="mb-2">
    {title && (
      <Text
        variant="muted"
        size="l2"
        className="mb-3 ml-1 text-xs font-bold tracking-wider uppercase">
        {title}
      </Text>
    )}
    <View className="overflow-hidden">
      {items.map((item) => (
        <View key={item.label} className="mb-1">
          <MenuRow
            label={item.label}
            subLabel={item.subLabel}
            icon={item.icon}
            tone={item.destructive ? 'error' : 'neutral'}
            destructive={item.destructive}
            trailing={item.trailing}
            onPress={item.onPress}
            bgClassName={
              item.destructive
                ? 'bg-error-soft rounded-xl'
                : 'bg-muted/45 border border-border/45 rounded-xl'
            }
            className="px-0.5 py-2.5"
          />
        </View>
      ))}
    </View>
  </View>
);
