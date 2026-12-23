import { GroupItem, GroupType } from '../types';
import { formatNumber } from '@/utils/formatNumber';
import { APP_CONSTANTS } from '@/core/constants/app.constants';
import { getLedgerLabel } from '@/core/constants/ledgerConfig';

interface GroupCardDisplayInfo {
  balanceText: string;
  balanceClass: string;
  amountColorClass: string;
  amountLabel: string;
}

/**
 * Calculates display text and classes for GroupCard balances and amounts using global ledger logic.
 */
const displayCache = new WeakMap<GroupItem, GroupCardDisplayInfo>();

export const getGroupCardDisplayInfo = (item: GroupItem): GroupCardDisplayInfo => {
  const cached = displayCache.get(item);
  if (cached) return cached;

  const isFriend = item.group_type === GroupType.FRIEND;

  const hasStaleSpendDisplay =
    !isFriend &&
    item.display_label === 'Total Spend' &&
    (item.total_group_spend ?? 0) <= 0 &&
    ((item.total_group_income ?? 0) > 0 || (item.total_group_investment ?? 0) > 0);

  // 1. If backend provided smart display fields, use them directly (unless stale Total Spend with zero actual spend and active income/investment)
  if (item.display_amount !== undefined && item.display_label && !hasStaleSpendDisplay) {
    const variant = item.display_variant || 'default';
    let amountColorClass = 'text-foreground';
    let balanceClass = 'text-muted-foreground font-semibold';

    if (isFriend) {
      if (variant === 'income') {
        amountColorClass = 'text-income';
        balanceClass = 'text-income font-bold';
      } else if (variant === 'investment') {
        amountColorClass = 'text-investment';
        balanceClass = 'text-investment font-bold';
      } else if (variant === 'expense') {
        amountColorClass = 'text-expense';
        balanceClass = 'text-expense font-bold';
      }
    }

    let balanceText = item.display_label;
    if (!isFriend && balanceText === 'Settled') {
      balanceText = 'Total Spend';
    }

    const display = {
      balanceText,
      balanceClass,
      amountColorClass,
      amountLabel: formatNumber(item.display_amount, {
        currency: APP_CONSTANTS.DEFAULT_CURRENCY_SYMBOL,
        compact: true,
      }),
    };
    displayCache.set(item, display);
    return display;
  }

  // 2. Client-side fallback computation
  const balance = item.my_net_balance ?? 0;
  const status = item.overall_net_status?.toUpperCase();

  if (isFriend) {
    let effectiveAmount = balance;
    if (status === 'YOU_GET') effectiveAmount = 1;
    else if (status === 'YOU_PAY') effectiveAmount = -1;

    const ledgerInfo = getLedgerLabel(item.group_type, effectiveAmount);
    const amountToDisplay = item.overall_net_balance ?? Math.abs(balance);
    const display = {
      balanceText: ledgerInfo.text,
      balanceClass: ledgerInfo.colorClass,
      amountColorClass: effectiveAmount === 0 ? 'text-foreground' : ledgerInfo.colorClass,
      amountLabel: formatNumber(amountToDisplay, {
        currency: APP_CONSTANTS.DEFAULT_CURRENCY_SYMBOL,
        compact: true,
      }),
    };
    displayCache.set(item, display);
    return display;
  }

  // Shared Groups (Single-member Self or Multi-member)
  const spend = item.total_group_spend ?? 0;
  const income = item.total_group_income ?? 0;
  const investment = item.total_group_investment ?? 0;

  let amountToDisplay = 0;
  let balanceText = 'No Activity';

  if (spend > 0) {
    amountToDisplay = spend;
    balanceText = 'Total Spend';
  } else if (income > 0) {
    amountToDisplay = income;
    balanceText = 'Total Income';
  } else if (investment > 0) {
    amountToDisplay = investment;
    balanceText = 'Total Invested';
  }

  const display = {
    balanceText,
    balanceClass: 'text-muted-foreground font-semibold',
    amountColorClass: 'text-foreground',
    amountLabel: formatNumber(amountToDisplay, {
      currency: APP_CONSTANTS.DEFAULT_CURRENCY_SYMBOL,
      compact: true,
    }),
  };
  displayCache.set(item, display);
  return display;
};
