import React, { memo } from 'react';
import { View } from 'react-native';
import { ActionItem } from './ActionItem';
import { HUB_ACTION_ICONS } from '@/core/constants/ledgerConfig';
import { useTheme } from '@/core/hooks/useTheme';

const BOT_ICON = require('@/assets/images/tab-icons/bot.png');

interface HubNavigationGridProps {
  onPressGroups: () => void;
  onPressFriends: () => void;
  onPressAI: () => void;
  onPressTransactions: () => void;
}

export const HubNavigationGrid: React.FC<HubNavigationGridProps> = memo(
  ({ onPressGroups, onPressFriends, onPressAI, onPressTransactions }) => {
    const { colors, isDark } = useTheme();
    return (
      <View className="mb-4">
        <View className="flex-row items-stretch gap-x-1">
          <ActionItem
            layout="tile"
            label="My groups"
            icon={HUB_ACTION_ICONS.GROUP}
            variant="custom"
            iconBgColor={`${colors.finance.income}${isDark ? '30' : '20'}`}
            iconColor={colors.finance.income}
            tileIconSize={36}
            tileLabelSize="l2"
            className="min-h-22 border px-1 py-3"
            tileStyle={{
              backgroundColor: `${colors.finance.income}${isDark ? '18' : '0D'}`,
              borderColor: `${colors.finance.income}1A`,
              overflow: 'hidden',
            }}
            onPress={onPressGroups}
          />
          <ActionItem
            layout="tile"
            label="My friends"
            icon="people-outline"
            variant="custom"
            iconBgColor={`${colors.finance.settlement}${isDark ? '30' : '20'}`}
            iconColor={colors.finance.settlement}
            tileIconSize={36}
            tileLabelSize="l2"
            className="min-h-22 border px-1 py-3"
            tileStyle={{
              backgroundColor: `${colors.finance.settlement}${isDark ? '18' : '0D'}`,
              borderColor: `${colors.finance.settlement}1A`,
              overflow: 'hidden',
            }}
            onPress={onPressFriends}
          />
          <ActionItem
            layout="tile"
            label="BahiAI"
            imageSource={BOT_ICON}
            variant="ai"
            gradientColors={
              isDark ? [colors.primary, colors.secondary] : [colors.success, colors.primary]
            }
            iconColor={colors.white}
            tileIconSize={36}
            tileLabelSize="l2"
            className="border-primary/15 bg-primary/5 min-h-22 border px-1 py-3"
            onPress={onPressAI}
          />
          <ActionItem
            layout="tile"
            label="Transactions"
            icon={HUB_ACTION_ICONS.TRANSACTION}
            variant="custom"
            iconBgColor={`${colors.finance.investment}${isDark ? '30' : '20'}`}
            iconColor={colors.finance.investment}
            tileIconSize={36}
            tileLabelSize="l2"
            className="border-investment/10 bg-investment/5 min-h-22 border px-1 py-3"
            onPress={onPressTransactions}
          />
        </View>
      </View>
    );
  }
);

HubNavigationGrid.displayName = 'HubNavigationGrid';
