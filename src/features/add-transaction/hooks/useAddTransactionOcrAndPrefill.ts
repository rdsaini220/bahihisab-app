import { useCallback, useEffect, useRef } from 'react';
import { Category } from '@/features/category/types';
import { findBestCategoryMatch } from '@/features/category/utils/categoryMatcher';
import { FriendItem } from '@/features/friends/types';
import { GroupItem, MyGroupItem } from '@/features/groups/types';
import { ScannedData } from '@/features/ocr/store/useOcrStore';
import { useAddFriend } from '@/features/selection/hooks/useAddFriend';
import { findFriendByMerchantName, matchNameScore } from '@/utils/contactHelper';
import { TransactionType } from '../constants';
import { Attachment } from '../components/AttachmentPicker';
import { PaidByItem, SelectedContextType, SelectedFriendContext, SplitDetailItem } from '../types';
import {
  buildFriendContextFromGroup,
  buildOcrNotesSummary,
  buildSinglePayer,
  extractAvatarUrl,
  findOtherGroupMember,
  parseOcrDateToIso,
} from '../utils/contextResolver';

interface UseAddTransactionOcrAndPrefillParams {
  transactionId?: string;
  scannedData: ScannedData | null;
  clearScannedData: () => void;
  source?: string;
  initialAmount?: string;
  groupId?: string;
  payerId?: string;
  friendId?: string;
  amount: string;
  currentUserId: string;
  getAuthUserId: () => string;
  friends: FriendItem[];
  groupsList: MyGroupItem[];
  categoriesList: Category[];
  isLoadingFriends: boolean;
  isLoadingGroups: boolean;
  setIsSelectorOpen: (open: boolean) => void;
  setSelectedContext: (ctx: SelectedContextType | null) => void;
  setAmount: (val: string) => void;
  setDescription: (val: string) => void;
  setTransactionType: (val: string) => void;
  setPaidBy: (val: PaidByItem[]) => void;
  setSplitDetails: (val: SplitDetailItem[]) => void;
  setSelectedDate: (val: string) => void;
  setAttachments: (val: Attachment[]) => void;
  setNotes: (val: string) => void;
  setCategory: (cat: Category | null) => void;
}

/**
 * Coordinates OCR receipt/UPI parser auto-fill, friend/group matching,
 * and Debt Reminder SETTLEMENT prefill.
 */
export function useAddTransactionOcrAndPrefill({
  transactionId,
  scannedData,
  clearScannedData,
  source,
  initialAmount,
  groupId,
  payerId,
  friendId,
  amount,
  currentUserId,
  getAuthUserId,
  friends,
  groupsList,
  categoriesList,
  isLoadingFriends,
  isLoadingGroups,
  setIsSelectorOpen,
  setSelectedContext,
  setAmount,
  setDescription,
  setTransactionType,
  setPaidBy,
  setSplitDetails,
  setSelectedDate,
  setAttachments,
  setNotes,
  setCategory,
}: UseAddTransactionOcrAndPrefillParams) {
  const pendingOcrType = useRef<'CREDIT' | 'DEBIT' | 'UNKNOWN'>(scannedData?.type || 'UNKNOWN');
  if (scannedData?.type && pendingOcrType.current === 'UNKNOWN') {
    pendingOcrType.current = scannedData.type;
  }
  const isOcrPrefillApplied = useRef(false);
  const isOcrApplied = useRef(false);
  const isDebtReminderApplied = useRef(false);

  const applyFriendContext = useCallback(
    (
      friend: {
        id: string;
        name: string;
        phone: string;
        avatar?: string;
        friend_group_id?: string;
      },
      isCredit: boolean,
      numAmount: number
    ) => {
      const authUserId = getAuthUserId();

      setSelectedContext({
        id: friend.id,
        name: friend.name,
        phone: friend.phone,
        avatar: friend.avatar,
        friend_group_id: friend.friend_group_id,
        group_type: 'FRIEND',
      } as SelectedFriendContext);
      setIsSelectorOpen(false);
      setTransactionType('SETTLEMENT');

      if (isCredit) {
        setDescription(`Received from ${friend.name}`);
        setPaidBy(buildSinglePayer(friend.id, numAmount));
        setSplitDetails([
          {
            user_id: authUserId,
            id: authUserId,
            owed_amount: numAmount,
            split_method: 'EQUAL',
          },
        ]);
      } else {
        setDescription(`Paid to ${friend.name}`);
        setPaidBy(buildSinglePayer(authUserId, numAmount));
        setSplitDetails([
          {
            user_id: friend.id,
            id: friend.id,
            owed_amount: numAmount,
            split_method: 'EQUAL',
          },
        ]);
      }
    },
    [
      getAuthUserId,
      setDescription,
      setIsSelectorOpen,
      setPaidBy,
      setSelectedContext,
      setSplitDetails,
      setTransactionType,
    ]
  );

  const { addFriend } = useAddFriend({
    navigateOnSuccess: false,
    onSuccess: (groupData, friendItem) => {
      const authUserId = getAuthUserId().toLowerCase();
      const otherMember = findOtherGroupMember(groupData.members, authUserId);
      const friendIdVal = friendItem?.id || otherMember?.user_id;
      if (friendIdVal) {
        const friendObj = {
          id: String(friendIdVal),
          name: friendItem?.name || otherMember?.name || groupData.name,
          phone: friendItem?.phone || otherMember?.phone_number || '',
          avatar: extractAvatarUrl(friendItem?.avatar) || extractAvatarUrl(otherMember?.avatar),
          friend_group_id: groupData.id,
        };
        const numAmount = parseFloat(scannedData?.amount || amount) || 0;
        const isCredit = pendingOcrType.current === 'CREDIT' || scannedData?.type === 'CREDIT';
        applyFriendContext(friendObj, isCredit, numAmount);
      }
    },
  });

  // 1. Immediate OCR prefill (does not wait for contacts/groups sync)
  useEffect(() => {
    if (transactionId || !scannedData || isOcrPrefillApplied.current) return;

    isOcrPrefillApplied.current = true;
    const cleanedAmount = scannedData.amount?.replace(/[^0-9.]/g, '') || '';

    if (cleanedAmount) setAmount(cleanedAmount);
    if (scannedData.merchantName) {
      setDescription(
        scannedData.type === 'CREDIT'
          ? `Received from ${scannedData.merchantName}`
          : `Paid to ${scannedData.merchantName}`
      );
    }
    if (scannedData.type === 'CREDIT') setTransactionType('INCOME');
    if (scannedData.type === 'DEBIT') {
      setTransactionType('EXPENSE');
      const numericAmount = parseFloat(cleanedAmount) || 0;
      setPaidBy(buildSinglePayer(currentUserId, numericAmount));
    }
    const parsedIso = parseOcrDateToIso(scannedData.date);
    if (parsedIso) setSelectedDate(parsedIso);

    if (scannedData.imageUri) {
      setAttachments([{ uri: scannedData.imageUri, type: 'image' }]);
    }

    const ocrNotes = buildOcrNotesSummary(scannedData);
    if (ocrNotes) setNotes(ocrNotes);
  }, [
    transactionId,
    scannedData,
    currentUserId,
    setAmount,
    setAttachments,
    setDescription,
    setNotes,
    setPaidBy,
    setSelectedDate,
    setTransactionType,
  ]);

  // 2. OCR contact/group resolution once friends & groups finish loading
  useEffect(() => {
    if (transactionId || !scannedData || isOcrApplied.current) return;
    if (isLoadingFriends || isLoadingGroups) return;

    isOcrApplied.current = true;
    pendingOcrType.current = scannedData.type || 'UNKNOWN';

    let numAmount = 0;
    if (scannedData.amount) {
      const cleanedAmount = scannedData.amount.replace(/[^0-9.]/g, '');
      setAmount(cleanedAmount);
      numAmount = parseFloat(cleanedAmount) || 0;
    }

    if (scannedData.imageUri) {
      setAttachments([{ uri: scannedData.imageUri, type: 'image' }]);
    }

    const parsedIso = parseOcrDateToIso(scannedData.date);
    if (parsedIso) setSelectedDate(parsedIso);

    const ocrNotes = buildOcrNotesSummary(scannedData);
    if (ocrNotes) setNotes(ocrNotes);

    const isCredit = scannedData.type === 'CREDIT';
    const targetTxnType: TransactionType = isCredit ? 'INCOME' : 'EXPENSE';
    setTransactionType(targetTxnType);

    if (scannedData.merchantName) {
      setDescription(
        isCredit
          ? `Received from ${scannedData.merchantName}`
          : `Paid to ${scannedData.merchantName}`
      );
    }

    if (categoriesList.length > 0) {
      const textToMatch = scannedData.merchantName?.trim() || '';
      const ocrMatchedCat = textToMatch
        ? findBestCategoryMatch(textToMatch, categoriesList, targetTxnType)
        : null;
      setCategory(ocrMatchedCat || null);
    }

    if (!isCredit && scannedData.type === 'DEBIT') {
      setPaidBy(buildSinglePayer(currentUserId, numAmount));
    }

    if (scannedData.merchantName) {
      const friendMatch = findFriendByMerchantName(friends, scannedData.merchantName);
      if (friendMatch) {
        applyFriendContext(
          {
            id: friendMatch.id,
            name: friendMatch.name,
            phone: friendMatch.phone,
            avatar: friendMatch.avatar?.url || undefined,
            friend_group_id: friendMatch.friend_group_id,
          },
          isCredit,
          numAmount
        );
        clearScannedData();
        return;
      }

      let bestGroupMatch: MyGroupItem | undefined;
      let highestGroupScore = 0;
      for (const g of groupsList) {
        if (g.group_type !== 'FRIEND') continue;
        const otherMember = findOtherGroupMember(g.members, currentUserId);
        const score = matchNameScore(otherMember?.name || g.name, scannedData.merchantName);
        if (score >= 95 && score > highestGroupScore) {
          highestGroupScore = score;
          bestGroupMatch = g;
        }
      }

      if (bestGroupMatch) {
        const otherMember = findOtherGroupMember(bestGroupMatch.members, currentUserId);
        if (otherMember) {
          applyFriendContext(
            {
              id: String(otherMember.user_id),
              name: otherMember.name || bestGroupMatch.name,
              phone: otherMember.phone_number || '',
              avatar: extractAvatarUrl(otherMember.avatar),
              friend_group_id: bestGroupMatch.id,
            },
            isCredit,
            numAmount
          );
          clearScannedData();
          return;
        }
      }
    }

    clearScannedData();
  }, [
    transactionId,
    scannedData,
    friends,
    groupsList,
    categoriesList,
    isLoadingFriends,
    isLoadingGroups,
    clearScannedData,
    addFriend,
    currentUserId,
    applyFriendContext,
    setAmount,
    setAttachments,
    setCategory,
    setDescription,
    setNotes,
    setPaidBy,
    setSelectedDate,
    setTransactionType,
  ]);

  // 3. Debt Reminder Auto-Fill Logic
  useEffect(() => {
    if (transactionId || source !== 'DEBT_REMINDER' || isDebtReminderApplied.current) return;
    if (isLoadingGroups || isLoadingFriends) return;

    isDebtReminderApplied.current = true;
    const numAmount = parseFloat(initialAmount || '0') || 0;

    setTransactionType('SETTLEMENT');
    setPaidBy(buildSinglePayer(String(payerId || currentUserId), numAmount));
    setSplitDetails([
      {
        user_id: String(friendId || currentUserId),
        id: String(friendId || currentUserId),
        owed_amount: numAmount,
        split_method: 'EQUAL',
      },
    ]);

    if (groupId || friendId || payerId) {
      const groupMatch = groupsList.find((g) => g.id === groupId);
      if (groupMatch) {
        if (groupMatch.group_type === 'FRIEND') {
          setSelectedContext(
            buildFriendContextFromGroup(groupMatch, friends, getAuthUserId(), friendId)
          );
        } else {
          setSelectedContext({
            id: groupMatch.id,
            name: groupMatch.name,
            group_type: groupMatch.group_type,
            members: groupMatch.members || [],
          } as GroupItem);
        }
        setIsSelectorOpen(false);
      } else {
        const targetFriendId = String(friendId || (payerId !== currentUserId ? payerId : '') || '');
        const friendMatch = friends.find(
          (f) =>
            f.friend_group_id === groupId || (targetFriendId && String(f.id) === targetFriendId)
        );
        if (friendMatch) {
          setSelectedContext({
            id: String(friendMatch.id),
            name: friendMatch.name,
            phone: friendMatch.phone || '',
            avatar: extractAvatarUrl(friendMatch.avatar),
            friend_group_id: friendMatch.friend_group_id || groupId,
            group_type: 'FRIEND',
          } as SelectedFriendContext);
          setIsSelectorOpen(false);
        }
      }
    }
  }, [
    transactionId,
    source,
    initialAmount,
    groupId,
    payerId,
    friendId,
    groupsList,
    friends,
    isLoadingGroups,
    isLoadingFriends,
    currentUserId,
    getAuthUserId,
    setIsSelectorOpen,
    setPaidBy,
    setSelectedContext,
    setSplitDetails,
    setTransactionType,
  ]);

  return {
    pendingOcrType,
    isOcrApplied,
  };
}
