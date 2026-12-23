import { TransactionItem } from '../types';
import { colors } from '@/core/theme/colors';
import { useTheme } from '@/core/hooks/useTheme';

interface CategoryStyles {
  bg: string;
  iconColor: string;
  icon: string;
  iconType: string;
}

/**
 * Returns style attributes (background class, icon color, icon name, and icon type)
 * for a transaction list item's icon.
 *
 * Rules:
 * 1. For SETTLEMENT transactions:
 *    - Uses a handshake icon.
 *    - If the current user paid: background is red ('bg-expense-soft') and icon is red (colors.finance.expense).
 *    - If the user received: background is green ('bg-income-soft') and icon is green (colors.finance.income).
 *
 * 2. For standard transactions:
 *    - Uses a neutral gray background ('bg-muted') and gray icon (colors.gray[700] / gray[200]).
 *
 * @param item - The transaction item details
 * @param myId - Current user ID to determine payer status
 * @param isFriendView - Optional boolean for view context
 * @returns Style object with bg, iconColor, icon, and iconType
 */
export const getCategoryStyles = (
  item: TransactionItem,
  myId: string,
  isDark: boolean
): CategoryStyles => {
  if (item.transaction_type === 'SETTLEMENT') {
    const primaryPayer = item.paid_by[0];
    const amIPayer = primaryPayer?.user_id === myId;
    return {
      bg: amIPayer ? 'bg-expense-soft' : 'bg-income-soft',
      iconColor: amIPayer ? colors.finance.expense : colors.finance.income,
      icon: 'handshake',
      iconType: 'MaterialCommunityIcons',
    };
  }

  // Use muted background and dynamic gray icon color for all standard categories
  return {
    bg: 'bg-muted',
    iconColor: isDark ? colors.gray[200] : colors.gray[700],
    icon: item.category_icon || 'cart',
    iconType: item.category_icon_type || 'MaterialCommunityIcons',
  };
};

export const useCategoryStyles = (
  item: TransactionItem,
  myId: string,
  _isFriendView?: boolean
): CategoryStyles => {
  const { isDark } = useTheme();
  return getCategoryStyles(item, myId, isDark);
};
