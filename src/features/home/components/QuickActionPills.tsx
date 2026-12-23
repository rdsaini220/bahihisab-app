import React, { memo } from 'react';
import { View } from 'react-native';
import { ActionItem } from './ActionItem';
import { HUB_ACTION_ICONS } from '@/core/constants/ledgerConfig';

interface QuickActionPillsProps {
  onNavigateToCreateGroup: () => void;
  onNavigateToAddFriends: () => void;
  onNavigateToScanReceipt: () => void;
  onNavigateToAddTransaction: () => void;
}

export const QuickActionPills: React.FC<QuickActionPillsProps> = memo(
  ({
    onNavigateToCreateGroup,
    onNavigateToAddFriends,
    onNavigateToScanReceipt,
    onNavigateToAddTransaction,
  }) => {
    return (
      <View className="mb-4 flex-col gap-y-2.5">
        <View className="flex-row items-center gap-x-2.5">
          <ActionItem
            layout="pill"
            label="New group"
            icon={HUB_ACTION_ICONS.NEW_GROUP}
            variant="new-group"
            onPress={onNavigateToCreateGroup}
          />
          <ActionItem
            layout="pill"
            label="Add friends"
            icon={HUB_ACTION_ICONS.ADD_FRIEND}
            variant="add-friend"
            onPress={onNavigateToAddFriends}
          />
        </View>

        <View className="flex-row items-center gap-x-2.5">
          <ActionItem
            layout="pill"
            label="Scan receipt"
            icon={HUB_ACTION_ICONS.SCAN}
            variant="scan"
            onPress={onNavigateToScanReceipt}
          />
          <ActionItem
            layout="pill"
            label="Add transaction"
            icon={HUB_ACTION_ICONS.ADD_TRANSACTION}
            variant="add-transaction"
            onPress={onNavigateToAddTransaction}
          />
        </View>
      </View>
    );
  }
);

QuickActionPills.displayName = 'QuickActionPills';
