import React, { memo } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/components/ui/atoms/Text';
import { MenuRow } from '@/components/ui/molecules/MenuRow';

export interface SettingsMenuItem {
  key: string;
  label: string;
  subLabel?: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  trailing?: React.ReactNode;
  onPress?: () => void;
  destructive?: boolean;
}

interface SettingsMenuGroupProps {
  title: string;
  items: SettingsMenuItem[];
}

/**
 * BahiPen-style open-canvas grouped menu section.
 * Uses uppercase tracked section label + clean icon squares with subtle border.
 */
export const SettingsMenuGroup: React.FC<SettingsMenuGroupProps> = memo(({ title, items }) => {
  if (items.length === 0) return null;
  return (
  <View className="mb-3">
    <Text
      variant="muted"
      size="l2"
      className="mb-2 ml-1 text-xs font-bold uppercase tracking-wider">
      {title}
    </Text>

    <View>
      {items.map((item) => (
        <View key={item.key} className="mb-1">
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
});

SettingsMenuGroup.displayName = 'SettingsMenuGroup';
