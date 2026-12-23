import type { FilterChipOption } from '@/components/ui/molecules/FilterChipBar';
import { colors } from '@/core/theme/colors';

export type FeedTransactionFilter = 'ALL' | 'EXPENSE' | 'INCOME' | 'INVESTMENT' | 'SETTLEMENT';

export const SHARED_FEED_FILTER_OPTIONS: FilterChipOption<FeedTransactionFilter>[] = [
  { label: 'All', value: 'ALL' },
  {
    label: 'Expense',
    value: 'EXPENSE',
    icon: 'arrow-up-outline',
    iconColor: colors.finance.expense,
  },
  {
    label: 'Income',
    value: 'INCOME',
    icon: 'arrow-down-outline',
    iconColor: colors.finance.income,
  },
  {
    label: 'Invest',
    value: 'INVESTMENT',
    icon: 'trending-up-outline',
    iconColor: colors.finance.investment,
  },
  {
    label: 'Settle',
    value: 'SETTLEMENT',
    icon: 'swap-horizontal-outline',
    iconColor: colors.finance.settlement,
  },
];

export const SOLO_FEED_FILTER_OPTIONS: FilterChipOption<FeedTransactionFilter>[] = [
  { label: 'All', value: 'ALL' },
  {
    label: 'Expense',
    value: 'EXPENSE',
    icon: 'arrow-up-outline',
    iconColor: colors.finance.expense,
  },
  {
    label: 'Income',
    value: 'INCOME',
    icon: 'arrow-down-outline',
    iconColor: colors.finance.income,
  },
  {
    label: 'Invest',
    value: 'INVESTMENT',
    icon: 'trending-up-outline',
    iconColor: colors.finance.investment,
  },
];
