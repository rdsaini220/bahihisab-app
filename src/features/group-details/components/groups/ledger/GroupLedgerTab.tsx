import React from 'react';
import { View, ActivityIndicator } from 'react-native';
import { EmptyState } from '@/components/feedback/EmptyState';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { useGroupLedgerQuery } from '../../../hooks/useGroupDetails';
import { SettingsSectionHeader } from '../../common/SettingsListRow';
import { GroupLedgerItem } from './GroupLedgerItem';
import { useTheme } from '@/core/hooks/useTheme';
import { GroupMemberLedger } from '../../../types';

interface GroupLedgerTabProps {
  groupId: string;
  currency: string;
  enabled?: boolean;
}

/** Full-bleed Ledger tab matching the Transaction Feed / Manage visual language. */
export const GroupLedgerTab = ({ groupId, currency, enabled = true }: GroupLedgerTabProps) => {
  const { colors } = useTheme();
  const {
    data: ledgerResponse,
    isLoading,
    error,
    refetch,
    isRefetching,
  } = useGroupLedgerQuery(groupId, enabled);

  if (isLoading) {
    return (
      <View className="bg-card items-center justify-center py-12">
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (error) {
    return (
      <AppContainer className="py-6">
        <EmptyState
          type="error"
          title="Failed to load ledger"
          description="We couldn't fetch the group ledger. Please try again later."
          icon="alert-circle-outline"
          actionLabel="Try Again"
          onAction={() => void refetch()}
          loading={isRefetching}
        />
      </AppContainer>
    );
  }

  const ledgers = ledgerResponse?.ledgers || [];

  if (ledgers.length === 0) {
    return (
      <AppContainer className="py-6">
        <EmptyState
          title="No Ledger Data"
          description="Add some transactions to see the ledger breakdown."
          icon="wallet-outline"
        />
      </AppContainer>
    );
  }

  return (
    <View className="bg-card flex-1">
      <SettingsSectionHeader title={`Member Ledgers (${ledgers.length})`} />
      {ledgers.map((ledger: GroupMemberLedger, index: number) => (
        <GroupLedgerItem
          key={ledger.user_id}
          ledger={ledger}
          currency={currency}
          showDivider={index < ledgers.length - 1}
        />
      ))}
    </View>
  );
};
