import { TransactionItem } from '@/types/transactions';
import { DetailsListElement } from '../components/common/DetailsFlashList';
import { getTransactionRowPresentation } from './transactionRowPresentation';

interface BuildTransactionFeedParams {
  isLoading: boolean;
  transactions: TransactionItem[];
  groupedTransactions: [string, TransactionItem[]][];
  myId: string;
  friendId?: string;
}

/**
 * Builds FlashList elements (`transaction_loading`, `transaction_empty`,
 * or grouped `transaction_header` + `transaction_item` entries) shared
 * between GroupDetailsContent and FriendDetailsContent.
 */
export function buildSummaryTransactionsFeed({
  isLoading,
  transactions,
  groupedTransactions,
  myId,
  friendId,
}: BuildTransactionFeedParams): DetailsListElement[] {
  if (isLoading && transactions.length === 0) {
    return [{ type: 'transaction_loading' }];
  }

  if (transactions.length === 0) {
    return [{ type: 'transaction_empty' }];
  }

  const elements: DetailsListElement[] = [];
  const day = new Date().toDateString();
  for (const [dateLabel, items] of groupedTransactions) {
    elements.push({ type: 'transaction_header', title: dateLabel });
    items.forEach((item, index) => {
      elements.push({
        type: 'transaction_item',
        data: item,
        display: getTransactionRowPresentation(item, myId, friendId, day),
        showDivider: index < items.length - 1,
      });
    });
  }
  return elements;
}
