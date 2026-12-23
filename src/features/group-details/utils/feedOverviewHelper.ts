import { formatNumber } from '@/utils/formatNumber';
import { BalanceDetail, GroupDetailResponse } from '../types';
import type { OverviewMetricTile } from '../components/common/GroupOverviewSheet';

export interface SummaryMetricsInput {
  summaryTitle: string;
  summaryAmount: number;
  breakdown?: {
    expense: number;
    income: number;
    investment: number;
  };
}

export interface DockSummaryDisplay {
  summaryTitle: string;
  summarySubtitle: string;
  summaryAmount: string;
  summaryStatusLabel?: string;
  summaryTone: 'income' | 'expense' | 'primary' | 'neutral';
}

export interface OverviewSheetDisplay {
  title: string;
  headerBadge?: string;
  primaryLabel: string;
  primaryAmount: string;
  secondaryLabel?: string;
  secondaryAmount?: string;
  secondaryTone: 'income' | 'expense' | 'neutral';
  metrics: OverviewMetricTile[];
  netTitle?: string;
  netAmount?: string;
  netStatusLabel?: string;
  netTone: 'income' | 'expense' | 'neutral';
}

const CURRENCY_FALLBACK = '₹';
const OVERVIEW_TILE_COMPACT_THRESHOLD = 100_000;
const formatOverviewTileValue = (value: number, currency: string): string =>
  formatNumber(value, {
    currency,
    compact: Math.abs(value) >= OVERVIEW_TILE_COMPACT_THRESHOLD,
  });

const resolveNetState = (
  groupDetails?: GroupDetailResponse,
  currency = CURRENCY_FALLBACK,
  balances?: readonly BalanceDetail[]
) => {
  let netBalance = 0;
  let status = (groupDetails?.overall_net_status || '').toUpperCase();

  if (balances && balances.length > 0) {
    netBalance = balances.reduce((sum, b) => {
      if (b.status === 'YOU_GET') return sum + (b.amount || 0);
      if (b.status === 'YOU_PAY') return sum - (b.amount || 0);
      return sum;
    }, 0);
    status = netBalance > 0.01 ? 'YOU_GET' : netBalance < -0.01 ? 'YOU_PAY' : 'SETTLED';
  } else if (
    groupDetails?.overall_net_balance !== undefined &&
    groupDetails?.overall_net_balance !== null
  ) {
    const mag = Math.abs(groupDetails.overall_net_balance);
    netBalance =
      status === 'YOU_PAY' ? -mag : status === 'YOU_GET' ? mag : (groupDetails.my_net_balance ?? 0);
  } else {
    netBalance = groupDetails?.my_net_balance ?? 0;
  }

  if (status === 'YOU_GET' || netBalance > 0.01) {
    return {
      tone: 'income' as const,
      statusLabel: 'You Get',
      signedFormatted: `+${formatNumber(Math.abs(netBalance), { currency })}`,
      netBalance,
    };
  }
  if (status === 'YOU_PAY' || netBalance < -0.01) {
    return {
      tone: 'expense' as const,
      statusLabel: 'You Pay',
      signedFormatted: `-${formatNumber(Math.abs(netBalance), { currency })}`,
      netBalance,
    };
  }
  return {
    tone: 'neutral' as const,
    statusLabel: 'Settled',
    signedFormatted: formatNumber(0, { currency }),
    netBalance: 0,
  };
};

export const buildDockSummaryDisplay = ({
  groupDetails,
  summary,
  balances,
  myShareAmount,
  isSingleMemberGroup,
  isFriendGroup,
}: {
  groupDetails?: GroupDetailResponse;
  summary?: SummaryMetricsInput;
  balances?: readonly BalanceDetail[];
  myShareAmount?: number;
  isSingleMemberGroup: boolean;
  isFriendGroup: boolean;
}): DockSummaryDisplay => {
  const currency = groupDetails?.currency || CURRENCY_FALLBACK;
  if (isFriendGroup) {
    const net = resolveNetState(groupDetails, currency, balances);
    return {
      summaryTitle: 'Net Balance',
      summarySubtitle: `Friend (${net.statusLabel})`,
      summaryAmount: net.signedFormatted,
      summaryTone: net.tone === 'neutral' ? 'primary' : net.tone,
    };
  }

  return {
    summaryTitle: summary?.summaryTitle || 'Total Spending',
    summarySubtitle: isSingleMemberGroup
      ? 'Book Overview'
      : typeof myShareAmount === 'number'
        ? `Your Share: ${formatNumber(myShareAmount, { currency })}`
        : 'Group Overview',
    summaryAmount: formatNumber(summary?.summaryAmount || 0, {
      currency,
    }),
    summaryTone: 'primary',
  };
};

export const buildOverviewSheetDisplay = ({
  groupDetails,
  summary,
  balances,
  myShareAmount,
  isSingleMemberGroup,
  isFriendGroup,
}: {
  groupDetails?: GroupDetailResponse;
  summary?: SummaryMetricsInput;
  balances?: readonly BalanceDetail[];
  myShareAmount?: number;
  isSingleMemberGroup: boolean;
  isFriendGroup: boolean;
}): OverviewSheetDisplay => {
  const currency = groupDetails?.currency || CURRENCY_FALLBACK;
  const expenseTotal = groupDetails?.total_group_spend ?? summary?.breakdown?.expense ?? 0;
  const incomeTotal = groupDetails?.total_group_income ?? summary?.breakdown?.income ?? 0;
  const investmentTotal =
    groupDetails?.total_group_investment ?? summary?.breakdown?.investment ?? 0;
  const net = resolveNetState(groupDetails, currency, balances);

  const metrics: OverviewMetricTile[] = [
    {
      key: 'expense',
      label: 'Expense',
      value: formatOverviewTileValue(expenseTotal, currency),
      tone: 'expense',
      icon: 'trending-up-outline',
    },
    {
      key: 'income',
      label: 'Income',
      value: formatOverviewTileValue(incomeTotal, currency),
      tone: 'income',
      icon: 'arrow-down-outline',
    },
    {
      key: 'investment',
      label: 'Investment',
      value: formatOverviewTileValue(investmentTotal, currency),
      tone: 'investment',
      icon: 'trending-up-outline',
    },
  ];

  const memberCount = groupDetails?.members?.length;
  const headerBadge = isFriendGroup
    ? '1-on-1 Shared Ledger'
    : isSingleMemberGroup
      ? 'Personal Book'
      : memberCount
        ? `${memberCount} members`
        : undefined;

  const secondaryLabel = isSingleMemberGroup && !isFriendGroup ? undefined : 'Your Share';
  const secondaryAmount =
    isSingleMemberGroup && !isFriendGroup
      ? undefined
      : formatNumber(isFriendGroup ? (groupDetails?.my_share ?? 0) : (myShareAmount ?? 0), {
          currency,
        });

  return {
    title: isFriendGroup
      ? 'Friend Overview'
      : isSingleMemberGroup
        ? 'Book Overview'
        : 'Group Overview',
    headerBadge,
    primaryLabel: isFriendGroup ? 'Total Shared' : summary?.summaryTitle || 'Total Spending',
    primaryAmount: formatNumber(
      isFriendGroup ? expenseTotal : (summary?.summaryAmount ?? expenseTotal),
      { currency }
    ),
    secondaryLabel,
    secondaryAmount,
    secondaryTone: 'neutral',
    metrics,
    netTitle: !isSingleMemberGroup || isFriendGroup ? 'Net Balance' : undefined,
    netAmount: !isSingleMemberGroup || isFriendGroup ? net.signedFormatted : undefined,
    netStatusLabel: !isSingleMemberGroup || isFriendGroup ? net.statusLabel : undefined,
    netTone: net.tone,
  };
};
