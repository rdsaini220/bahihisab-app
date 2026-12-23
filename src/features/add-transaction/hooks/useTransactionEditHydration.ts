import { MutableRefObject, useEffect, useState } from 'react';
import { FriendItem } from '@/features/friends/types';
import { enrichFriendItem } from '@/features/friends/utils/friendHelper';
import { Category } from '@/features/category/types';
import { GroupItem, GroupType, MyGroupItem } from '@/features/groups/types';
import { useTransactionDetailsQuery } from '@/features/transaction-details/hooks/useTransactionDetails';
import { PayerDetail, SplitPersonDetail } from '@/types/transactions';
import { Attachment } from '../components/AttachmentPicker';
import {
  PaidByItem,
  PaidMethod,
  SelectedContextType,
  SelectedFriendContext,
  SplitDetailItem,
  SplitMethod,
} from '../types';
import { extractAvatarUrl } from '../utils/contextResolver';

type FriendMemberWithContact = (PayerDetail | SplitPersonDetail) & {
  phone_number?: string;
  phone?: string;
};

interface UseTransactionEditHydrationParams {
  transactionId?: string;
  currentUserId: string;
  friends: FriendItem[];
  categoriesList: Category[];
  isCategoryManuallySelected: MutableRefObject<boolean>;
  setDescription: (val: string) => void;
  setAmount: (val: string) => void;
  setTransactionType: (val: string) => void;
  setPaymentMethod: (val: string) => void;
  setSelectedDate: (val: string) => void;
  setNotes: (val: string) => void;
  setPaidBy: (val: PaidByItem[]) => void;
  setPaidMethod: (val: PaidMethod) => void;
  setSplitDetails: (val: SplitDetailItem[]) => void;
  setSplitMethod: (val: SplitMethod) => void;
  setCategory: (val: Category | null) => void;
  setAttachments: (val: Attachment[]) => void;
  setSelectedContext: (val: SelectedContextType | null) => void;
}

/**
 * Fetches existing transaction details and hydrates all form state once in edit mode.
 */
export function useTransactionEditHydration({
  transactionId,
  currentUserId,
  friends,
  categoriesList,
  isCategoryManuallySelected,
  setDescription,
  setAmount,
  setTransactionType,
  setPaymentMethod,
  setSelectedDate,
  setNotes,
  setPaidBy,
  setPaidMethod,
  setSplitDetails,
  setSplitMethod,
  setCategory,
  setAttachments,
  setSelectedContext,
}: UseTransactionEditHydrationParams) {
  const [isInitialized, setIsInitialized] = useState(false);
  const [hydratedTransactionType, setHydratedTransactionType] = useState<string | null>(null);

  useEffect(() => {
    setIsInitialized(false);
    setHydratedTransactionType(null);
  }, [transactionId]);

  const {
    data: transaction,
    isLoading: isTransactionLoading,
    isError: isTransactionError,
    error: transactionError,
    isRefetching: isTransactionRefetching,
    refetch: refetchTransaction,
  } = useTransactionDetailsQuery(transactionId || '');

  useEffect(() => {
    if (!transaction || isInitialized) return;

    const normalizedTxnType = String(transaction.transaction_type || 'EXPENSE')
      .trim()
      .toUpperCase();

    setDescription(transaction.title);
    setAmount(String(transaction.amount));
    setTransactionType(normalizedTxnType);
    setHydratedTransactionType(normalizedTxnType);
    setPaymentMethod(transaction.payment_method);
    setSelectedDate(transaction.date);
    setNotes(transaction.description || '');

    const payers: PaidByItem[] = transaction.paid_by.map((p) => ({
      user_id: p.user_id,
      id: p.user_id,
      name: p.name,
      amount: p.amount,
    }));
    setPaidBy(payers);
    setPaidMethod(payers.length > 1 ? 'EXACT' : 'FULL');

    const splits: SplitDetailItem[] = transaction.split_details.map((s) => ({
      user_id: s.user_id,
      id: s.user_id,
      name: s.name,
      owed_amount: s.owed_amount,
      split_method: s.split_method as SplitMethod,
      percentage: s.percentage,
    }));
    setSplitDetails(splits);
    const rawMethod = splits[0]?.split_method;
    const method: SplitMethod =
      rawMethod === 'PERCENTAGE' ? 'PERCENTAGE' : rawMethod === 'EQUAL' ? 'EQUAL' : 'EXACT';
    setSplitMethod(method);

    if (categoriesList.length > 0) {
      const matched = categoriesList.find(
        (c) => c.name.toLowerCase() === transaction.category.toLowerCase()
      );
      setCategory(
        matched ||
          ({
            id: transaction.category,
            name: transaction.category,
            icon: transaction.category_icon,
            icon_type: transaction.category_icon_type,
          } as Category)
      );
    } else {
      setCategory({
        id: transaction.category,
        name: transaction.category,
        icon: transaction.category_icon,
        icon_type: transaction.category_icon_type,
      } as Category);
    }
    isCategoryManuallySelected.current = true;

    if (transaction.attachments) {
      setAttachments(
        transaction.attachments.map((att) => ({
          uri: att.url,
          id: att.id,
          attachment_id: att.id,
        }))
      );
    }

    if (transaction.group_id) {
      if (transaction.group_type === 'FRIEND') {
        const friendPayer = transaction.paid_by?.find((p) => String(p.user_id) !== currentUserId);
        const friendSplit = transaction.split_details?.find(
          (s) => String(s.user_id) !== currentUserId
        );
        const friendMember = (friendPayer || friendSplit) as FriendMemberWithContact | undefined;

        let friendName = friendMember?.name || '';
        if (!friendName && transaction.group_name) {
          const enriched = enrichFriendItem(
            {
              id: transaction.group_id,
              name: transaction.group_name,
              group_type: GroupType.FRIEND,
              description: '',
              currency: transaction.currency,
              organization_id: null,
              avatar: null,
              my_net_balance: 0,
              total_members: 2,
              members: [],
              total_group_spend: 0,
              created_at: transaction.created_at,
              updated_at: transaction.updated_at,
            } as GroupItem,
            currentUserId
          );
          friendName = enriched.name;
        }

        const matchedFriend = friends.find(
          (f) =>
            f.friend_group_id === transaction.group_id ||
            String(f.id) === String(friendMember?.user_id)
        );

        setSelectedContext({
          id: String(friendMember?.user_id || ''),
          name: friendName || transaction.group_name || '',
          phone: friendMember?.phone_number || friendMember?.phone || matchedFriend?.phone || '',
          avatar: extractAvatarUrl(friendMember?.avatar),
          friend_group_id: transaction.group_id,
          group_type: 'FRIEND',
        } as SelectedFriendContext);
      } else {
        setSelectedContext({
          id: transaction.group_id,
          name: transaction.group_name,
          group_type: transaction.group_type,
          avatar: null,
          total_members: 0,
        } as MyGroupItem);
      }
    }

    setIsInitialized(true);
  }, [
    transaction,
    isInitialized,
    categoriesList,
    currentUserId,
    friends,
    isCategoryManuallySelected,
    setAmount,
    setAttachments,
    setCategory,
    setDescription,
    setNotes,
    setPaidBy,
    setPaidMethod,
    setPaymentMethod,
    setSelectedContext,
    setSelectedDate,
    setSplitDetails,
    setSplitMethod,
    setTransactionType,
  ]);

  return {
    isInitialized,
    hydratedTransactionType,
    isTransactionLoading,
    isTransactionError,
    transactionError,
    isTransactionRefetching,
    refetchTransaction,
  };
}
