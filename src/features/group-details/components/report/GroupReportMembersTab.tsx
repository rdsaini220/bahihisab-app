import React, { memo, useMemo } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { Text } from '@/components/ui/atoms/Text';
import { Avatar } from '@/components/ui/atoms/Avatar';
import { StatusPill } from '@/components/ui/atoms/StatusPill';
import { EmptyState } from '@/components/feedback/EmptyState';
import { useTheme } from '@/core/hooks/useTheme';
import { formatCurrency } from '@/utils/currency';
import { BALANCE_STATUS_CONFIG, getLedgerLabel } from '@/core/constants/ledgerConfig';
import { useGroupLedgerQuery } from '@/features/group-details/hooks/useGroupDetails';
import { GroupMemberLedger } from '@/features/group-details/types';

interface GroupReportMembersTabProps {
  groupId: string;
  currency?: string;
  myUserId?: string;
  enabled?: boolean;
  startDate?: string;
  endDate?: string;
  periodLabel?: string;
}

interface MemberContributionRow {
  ledger: GroupMemberLedger;
  totalPaid: number;
  totalShare: number;
  paidPct: number;
}

const GroupReportMembersTab: React.FC<GroupReportMembersTabProps> = ({
  groupId,
  currency,
  myUserId,
  enabled = true,
  startDate,
  endDate,
  periodLabel,
}) => {
  const { colors } = useTheme();
  const {
    data: ledgerResponse,
    isLoading,
    error,
    refetch,
    isRefetching,
  } = useGroupLedgerQuery(groupId, enabled, { startDate, endDate });

  const fallbackGrandTotalPaid = useMemo(() => {
    const ledgers = ledgerResponse?.ledgers ?? [];
    return ledgers.reduce(
      (acc, l) => acc + (l.expense?.total_paid ?? 0) + (l.investment?.total_paid ?? 0),
      0
    );
  }, [ledgerResponse?.ledgers]);

  const totalGroupPaid =
    ledgerResponse?.total_outflow ?? Math.round(fallbackGrandTotalPaid * 100) / 100;

  const memberRows = useMemo<MemberContributionRow[]>(() => {
    const ledgers = ledgerResponse?.ledgers ?? [];
    if (ledgers.length === 0) return [];

    return ledgers
      .map((ledger) => {
        const legacyPaid = (ledger.expense?.total_paid ?? 0) + (ledger.investment?.total_paid ?? 0);
        const legacyShare =
          (ledger.expense?.total_share ?? 0) + (ledger.investment?.total_share ?? 0);
        const totalPaid = ledger.total_paid ?? Math.round(legacyPaid * 100) / 100;
        const totalShare = ledger.total_share ?? Math.round(legacyShare * 100) / 100;
        const paidPct =
          ledger.paid_percentage ??
          (totalGroupPaid > 0 ? Math.round((totalPaid / totalGroupPaid) * 100) : 0);

        return {
          ledger,
          totalPaid,
          totalShare,
          paidPct,
        };
      })
      .sort((a, b) => b.totalPaid - a.totalPaid);
  }, [ledgerResponse?.ledgers, totalGroupPaid]);

  if (isLoading && !isRefetching) {
    return (
      <View className="items-center justify-center py-12">
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (error) {
    return (
      <EmptyState
        type="error"
        title="Unable to load members report"
        description="Could not fetch member paid vs share contributions."
        icon="alert-circle-outline"
        actionLabel="Try Again"
        onAction={() => void refetch()}
        loading={isRefetching}
        className="my-2"
      />
    );
  }

  if (memberRows.length === 0) {
    return (
      <EmptyState
        title="No Member Contributions"
        description="Add group transactions to compare how much each member paid versus their share."
        icon="people-outline"
        className="my-2"
      />
    );
  }

  return (
    <View className="pb-4">
      <View className="mb-3 flex-row items-center justify-between">
        <View>
          <Text size="s2" className="text-foreground font-extrabold">
            Member Contributions
          </Text>
          <Text size="l2" variant="muted" className="mt-0.5 font-medium">
            {periodLabel
              ? `${periodLabel} Paid vs Share breakdown`
              : 'All-time group Paid vs Share breakdown'}
          </Text>
        </View>
        <StatusPill label={`${memberRows.length} members`} tone="neutral" size="xs" />
      </View>

      {memberRows.map(({ ledger, totalPaid, totalShare, paidPct }) => {
        const isMe = Boolean(myUserId && ledger.user_id === myUserId);
        const net = ledger.net_balance ?? 0;
        const tone = net > 0.01 ? 'income' : net < -0.01 ? 'expense' : 'neutral';
        const ledgerLabel = getLedgerLabel('SHARED', net);
        const netLabel =
          net > 0.01
            ? `${BALANCE_STATUS_CONFIG.YOU_GET.prefix}${formatCurrency(net, currency)} ${ledgerLabel.text}`
            : net < -0.01
              ? `${BALANCE_STATUS_CONFIG.YOU_PAY.prefix}${formatCurrency(Math.abs(net), currency)} ${ledgerLabel.text}`
              : 'Settled';

        return (
          <View
            key={ledger.user_id}
            className="bg-muted/50 border-border/40 mb-2.5 rounded-sm border p-3.5">
            <View className="flex-row items-center justify-between">
              <View className="mr-2 flex-1 flex-row items-center">
                <Avatar
                  source={ledger.avatar?.url || undefined}
                  name={ledger.name || 'Member'}
                  size="sm"
                />
                <View className="ml-3 flex-1">
                  <View className="flex-row items-center gap-x-1.5">
                    <Text size="p2" className="text-foreground font-bold" numberOfLines={1}>
                      {ledger.name || 'Member'}
                    </Text>
                    {isMe && <StatusPill label="You" tone="primary" size="xs" />}
                  </View>
                  <Text size="l2" variant="muted" className="mt-0.5 font-medium">
                    {paidPct}% of total paid
                  </Text>
                </View>
              </View>

              <StatusPill label={netLabel} tone={tone} size="xs" />
            </View>

            {/* Contribution Progress Bar */}
            <View className="bg-muted mt-3 h-2 w-full overflow-hidden rounded-full">
              <View
                className="bg-primary h-full rounded-full"
                style={{ width: `${Math.min(100, Math.max(0, paidPct))}%` }}
              />
            </View>

            {/* Paid vs Share metrics */}
            <View className="border-border/30 mt-3 flex-row items-center justify-between border-t pt-2.5">
              <View>
                <Text size="l2" variant="muted" className="font-semibold uppercase">
                  Paid
                </Text>
                <Text size="p2" className="text-foreground mt-0.5 font-extrabold">
                  {formatCurrency(totalPaid, currency)}
                </Text>
              </View>

              <View className="items-end">
                <Text size="l2" variant="muted" className="font-semibold uppercase">
                  Total Share
                </Text>
                <Text size="p2" className="text-foreground mt-0.5 font-extrabold">
                  {formatCurrency(totalShare, currency)}
                </Text>
              </View>
            </View>
          </View>
        );
      })}

      {/* Summary footer */}
      <View className="bg-primary/10 border-primary/20 mt-1 flex-row items-center justify-between rounded-sm border px-4 py-3">
        <Text size="p2" className="text-foreground font-extrabold">
          Total Group Spend
        </Text>
        <Text size="p1" className="text-foreground font-black">
          {formatCurrency(totalGroupPaid, currency)}
        </Text>
      </View>
    </View>
  );
};

export default memo(GroupReportMembersTab);
