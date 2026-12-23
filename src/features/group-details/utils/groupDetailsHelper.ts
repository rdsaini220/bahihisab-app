import { getLedgerLabel } from '@/core/constants/ledgerConfig';

import { formatMonthYear } from './formatDate';

interface GroupDetailsSummaryInfo {
  summaryTitle: string;
  summaryAmount: number;
  summaryColor: string;
  secondaryTitle?: string;
  secondaryAmount?: number;
  secondaryColor?: string;
  primaryFlow?: 'INCOME' | 'INVESTMENT' | 'EXPENSE' | 'MIXED' | 'SETTLEMENT';
  breakdown?: {
    income: number;
    expense: number;
    investment: number;
  };
}

/**
 * Utility function to calculate the summary card title, amount, and text color
 * for the group details screen using global ledger logic.
 */
export const getGroupDetailsSummary = (
  groupType: string,
  overallNetStatus: string | undefined,
  overallNetBalance: number,
  totalGroupSpend: number,
  totalGroupIncome: number = 0,
  netGroupSpend: number = 0,
  totalGroupInvestment: number = 0
): GroupDetailsSummaryInfo => {
  const isFriendGroup = groupType === 'FRIEND';

  if (isFriendGroup) {
    let effectiveAmount = overallNetBalance;
    const normalizedStatus = overallNetStatus?.toUpperCase();

    if (normalizedStatus === 'YOU_PAY') effectiveAmount = -1;
    else if (normalizedStatus === 'YOU_GET') effectiveAmount = 1;
    else if (normalizedStatus === 'SETTLED') effectiveAmount = 0;

    const ledgerInfo = getLedgerLabel(groupType, effectiveAmount);

    return {
      summaryTitle: ledgerInfo.text === 'Settled' ? 'Settled Up' : ledgerInfo.text,
      summaryAmount: overallNetBalance,
      summaryColor: ledgerInfo.colorClass,
      primaryFlow: 'SETTLEMENT',
    };
  }

  // Regular group (SHARED)
  const spend = totalGroupSpend || 0;
  const income = totalGroupIncome || 0;
  const investment = totalGroupInvestment || 0;

  const breakdown = {
    income,
    expense: spend,
    investment,
  };

  // Pure Income Group
  if (income > 0 && spend === 0 && investment === 0) {
    return {
      summaryTitle: 'Total Income',
      summaryAmount: income,
      summaryColor: 'text-income',
      primaryFlow: 'INCOME',
      breakdown,
    };
  }

  // Pure Investment Group
  if (investment > 0 && spend === 0 && income === 0) {
    return {
      summaryTitle: 'Total Invested',
      summaryAmount: investment,
      summaryColor: 'text-investment',
      primaryFlow: 'INVESTMENT',
      breakdown,
    };
  }

  // Pure Expense Group
  if (spend > 0 && income === 0 && investment === 0) {
    return {
      summaryTitle: 'Total Spending',
      summaryAmount: spend,
      summaryColor: 'text-foreground',
      primaryFlow: 'EXPENSE',
      breakdown,
    };
  }

  // Mixed Group (has more than 1 category active)
  const nonZeroCount = (spend > 0 ? 1 : 0) + (income > 0 ? 1 : 0) + (investment > 0 ? 1 : 0);
  const primaryFlow = nonZeroCount > 1 ? 'MIXED' : 'EXPENSE';

  let summaryTitle = 'Total Spending';
  let summaryAmount = spend;
  let summaryColor = 'text-foreground';

  let secondaryTitle: string | undefined = undefined;
  let secondaryAmount: number | undefined = undefined;
  let secondaryColor: string | undefined = undefined;

  if (spend > 0) {
    summaryTitle = 'Total Spending';
    summaryAmount = spend;
    summaryColor = 'text-foreground';
    if (income > 0) {
      secondaryTitle = 'Total Income';
      secondaryAmount = income;
      secondaryColor = 'text-income';
    } else if (investment > 0) {
      secondaryTitle = 'Total Invested';
      secondaryAmount = investment;
      secondaryColor = 'text-investment';
    }
  } else if (income > 0) {
    summaryTitle = 'Total Income';
    summaryAmount = income;
    summaryColor = 'text-income';
    if (investment > 0) {
      secondaryTitle = 'Total Invested';
      secondaryAmount = investment;
      secondaryColor = 'text-investment';
    }
  } else if (investment > 0) {
    summaryTitle = 'Total Invested';
    summaryAmount = investment;
    summaryColor = 'text-investment';
  }

  return {
    summaryTitle,
    summaryAmount,
    summaryColor,
    secondaryTitle,
    secondaryAmount,
    secondaryColor,
    primaryFlow,
    breakdown,
  };
};

export const groupTransactionsByMonth = <T extends { date: any }>(transactionsItems: T[]): [string, T[]][] => {
  return Object.entries(
    transactionsItems.reduce((acc, t) => {
      const label = formatMonthYear(t.date);
      if (!acc[label]) acc[label] = [];
      acc[label].push(t);
      return acc;
    }, {} as Record<string, T[]>)
  );
};

export interface LedgerMemberItem {
  user_id: string;
  name: string;
  avatar?: { url?: string; id?: string } | null;
  net_balance: number;
}

export const deriveBalancesFromLedger = (
  ledgers: LedgerMemberItem[],
  myId: string,
  currency: string = '₹'
) => {
  if (!ledgers || ledgers.length === 0) {
    return { balances: [], overallStatus: 'All Settled Up' };
  }

  const myLedger = ledgers.find((l) => String(l.user_id) === String(myId));
  const myNet = myLedger?.net_balance || 0;

  const otherMembers = ledgers.filter((l) => String(l.user_id) !== String(myId));
  const balances: any[] = [];

  if (myNet > 0.01) {
    // You paid more than your share: debtors owe money
    const debtors = otherMembers.filter((m) => m.net_balance < -0.01);
    const totalDebtorAmount = debtors.reduce((sum, m) => sum + Math.abs(m.net_balance), 0);

    debtors.forEach((m) => {
      const oweAmount = Math.abs(m.net_balance);
      const myShareOfOwed = totalDebtorAmount > 0
        ? (oweAmount * myNet) / totalDebtorAmount
        : oweAmount;
      const finalAmount = Math.min(oweAmount, Math.round(myShareOfOwed * 100) / 100);

      if (finalAmount > 0.01) {
        balances.push({
          user_id: m.user_id,
          user_name: m.name,
          avatar: m.avatar ? { url: m.avatar.url || '', id: m.avatar.id || '' } : null,
          amount: finalAmount,
          status: 'YOU_GET',
          currency,
          friend_group_id: '',
        });
      }
    });
  } else if (myNet < -0.01) {
    // You owe money: creditors get money
    const creditors = otherMembers.filter((m) => m.net_balance > 0.01);
    const totalCreditorAmount = creditors.reduce((sum, m) => sum + m.net_balance, 0);
    const myOwedAmount = Math.abs(myNet);

    creditors.forEach((m) => {
      const creditorAmount = m.net_balance;
      const myShareToCreditor = totalCreditorAmount > 0
        ? (myOwedAmount * creditorAmount) / totalCreditorAmount
        : myOwedAmount;
      const finalAmount = Math.min(creditorAmount, Math.round(myShareToCreditor * 100) / 100);

      if (finalAmount > 0.01) {
        balances.push({
          user_id: m.user_id,
          user_name: m.name,
          avatar: m.avatar ? { url: m.avatar.url || '', id: m.avatar.id || '' } : null,
          amount: finalAmount,
          status: 'YOU_PAY',
          currency,
          friend_group_id: '',
        });
      }
    });
  }

  let overallStatus = 'You are all settled up.';
  if (myNet > 0.01) {
    overallStatus = `Overall, You Get ₹${Math.abs(Math.round(myNet * 100) / 100)}`;
  } else if (myNet < -0.01) {
    overallStatus = `Overall, You Pay ₹${Math.abs(Math.round(myNet * 100) / 100)}`;
  }

  return { balances, overallStatus };
};
