import { useCallback, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { isCancel } from 'axios';

import { useAppMutation } from '@/core/hooks/useAppQuery';
import { useImageUpload, FileCategory } from '@/core/hooks/useImageUpload';
import { logger } from '@/core/lib/logger';
import { routes } from '@/core/navigation/routes';
import { assertCurrentSession, getSessionGeneration } from '@/core/session/sessionGeneration';
import { useAuthStore } from '@/core/store/auth.store';
import { useCelebrationStore } from '@/core/store/celebration.store';
import { toast } from '@/components/primitives/toast';
import { Category } from '@/features/category/types';
import { useUpdateDebtReminder } from '@/features/debt-reminders/hooks/useDebtReminders';
import { FriendItem } from '@/features/friends/types';
import { GroupDetailResponse, GroupItem, MyGroupItem } from '@/features/groups/types';
import { transactionDetailsQueryKeys } from '@/features/transaction-details/hooks/useTransactionDetails';
import { TransactionItem } from '@/types/transactions';

import { Attachment } from '../components/AttachmentPicker';
import { amountInputSchema } from '../schemas/addTransactionSchema';
import {
  PaidByItem,
  PaidMethod,
  SelectedContextType,
  SplitDetailItem,
  SplitMethod,
  SplitParticipant,
} from '../types';
import { buildSinglePayer, findOtherGroupMember } from '../utils/contextResolver';
import { buildFinancialSplits } from '../utils/financialSplits';
import { useInvalidateOnTransaction } from './useInvalidateOnTransaction';

interface TransactionMutationPayload {
  title: string;
  description?: string;
  group_id: string | null;
  amount: number;
  currency: string;
  category: string;
  date: string;
  paid_by: ReturnType<typeof buildFinancialSplits>['paid_by'];
  split_details: ReturnType<typeof buildFinancialSplits>['split_details'];
  transaction_type: string;
  payment_method: string;
  attachment_ids: string[];
  source: string;
}

type TransactionMutationResponse = TransactionItem | { data: TransactionItem };

interface UseTransactionSubmissionParams {
  transactionId?: string;
  groupId?: string;
  reminderId?: string;
  source?: string;
  isOcrSource: boolean;
  description: string;
  amount: string;
  notes: string;
  selectedContext: SelectedContextType | null;
  groupDetails?: GroupDetailResponse;
  isGroupDetailsLoading: boolean;
  participants: SplitParticipant[];
  isFriendContext: boolean;
  currentUserId: string;
  getAuthUserId: () => string;
  paidBy: PaidByItem[];
  splitDetails: SplitDetailItem[];
  transactionType: string;
  paidMethod: PaidMethod;
  splitMethod: SplitMethod;
  attachments: Attachment[];
  friends: FriendItem[];
  groupsList: MyGroupItem[];
  category: Category | null;
  selectedDate: string;
  paymentMethod: string;
  setFieldErrors: (errors: { amount?: boolean; description?: boolean; context?: boolean }) => void;
  handleBack: () => void;
}

/**
 * Handles form validation, split building, attachment upload & completion,
 * POST/PATCH transaction mutation, reminder updates, cache invalidation, and routing.
 */
export function useTransactionSubmission({
  transactionId,
  groupId,
  reminderId,
  source,
  isOcrSource,
  description,
  amount,
  notes,
  selectedContext,
  groupDetails,
  isGroupDetailsLoading,
  participants,
  isFriendContext,
  currentUserId,
  getAuthUserId,
  paidBy,
  splitDetails,
  transactionType,
  paidMethod,
  splitMethod,
  attachments,
  friends,
  groupsList,
  category,
  selectedDate,
  paymentMethod,
  setFieldErrors,
  handleBack,
}: UseTransactionSubmissionParams) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isUploading, setIsUploading] = useState(false);
  const saveInFlight = useRef(false);

  const updateDebtReminderMutation = useUpdateDebtReminder();
  const { mutateAsync: uploadImage, completeUpload } = useImageUpload();
  const { onTransactionSaved } = useInvalidateOnTransaction();

  const { mutateAsync: saveTransaction, isPending: isCreating } = useAppMutation<
    TransactionMutationResponse,
    TransactionMutationPayload
  >({
    endpoint: '/transactions',
    method: 'POST',
    showErrorToast: true,
    showSuccessToast: true,
    idempotent: true,
  });

  const { mutateAsync: updateTransaction, isPending: isUpdatingTx } = useAppMutation<
    TransactionMutationResponse,
    TransactionMutationPayload
  >({
    endpoint: `/transactions/${transactionId}`,
    method: 'PATCH',
    showErrorToast: true,
    showSuccessToast: true,
  });

  const isSaving = isCreating || isUpdatingTx;

  const handleSave = useCallback(async () => {
    if (saveInFlight.current || isSaving || isUploading) return;
    const saveSession = getSessionGeneration();

    const isDescriptionEmpty = !description.trim();
    const isAmountEmpty = !amount.trim();
    const numAmount = parseFloat(amount);
    const amountVal = isAmountEmpty ? null : amountInputSchema.safeParse(amount);
    const isAmountInvalid =
      isAmountEmpty ||
      isNaN(numAmount) ||
      numAmount <= 0 ||
      (amountVal !== null && !amountVal.success);
    const isContextMissing = !selectedContext;

    if (isDescriptionEmpty || isAmountInvalid || isContextMissing) {
      setFieldErrors({
        amount: isAmountInvalid,
        description: isDescriptionEmpty,
        context: isContextMissing,
      });
      return;
    }

    const isSharedGroup =
      selectedContext && 'group_type' in selectedContext && selectedContext.group_type !== 'FRIEND';
    const totalGroupMembers =
      (selectedContext as GroupItem)?.total_members || groupDetails?.total_members || 0;

    if (
      isSharedGroup &&
      totalGroupMembers > 1 &&
      (isGroupDetailsLoading || participants.length <= 1)
    ) {
      toast.info('Loading group members, please wait a moment...');
      return;
    }

    if (isFriendContext && isGroupDetailsLoading && participants.length < 2) {
      toast.info('Loading friend details, please wait a moment...');
      return;
    }

    const currency =
      groupDetails?.currency ||
      (selectedContext && 'currency' in selectedContext ? selectedContext.currency : undefined) ||
      useAuthStore.getState().user?.currency ||
      'INR';

    const authUserId = getAuthUserId();

    let effectivePaidBy = [...paidBy];
    if (effectivePaidBy.length === 0) {
      effectivePaidBy = buildSinglePayer(authUserId, numAmount);
    } else {
      effectivePaidBy = effectivePaidBy.map((p) => ({
        ...p,
        user_id:
          p.user_id === 'me' || (currentUserId && p.user_id === currentUserId)
            ? authUserId
            : p.user_id,
        id: p.id === 'me' || (currentUserId && p.id === currentUserId) ? authUserId : p.id,
      }));
    }

    let effectiveSplitDetails = [...splitDetails];
    if (effectiveSplitDetails.length === 0) {
      if (transactionType === 'SETTLEMENT') {
        const otherParticipant = participants.find(
          (p) =>
            String(p.id || p.user_id).toLowerCase() !==
            String(effectivePaidBy[0]?.user_id || '').toLowerCase()
        );
        if (otherParticipant) {
          const otherId = String(otherParticipant.id || otherParticipant.user_id);
          effectiveSplitDetails = [
            {
              user_id: otherId,
              id: otherId,
              name: otherParticipant.name || undefined,
              owed_amount: numAmount,
              split_method: 'EQUAL',
            },
          ];
        }
      } else if (isFriendContext) {
        const otherParticipant = participants.find(
          (p) => String(p.id || p.user_id).toLowerCase() !== authUserId.toLowerCase()
        );
        if (otherParticipant) {
          const otherId = String(otherParticipant.id || otherParticipant.user_id);
          effectiveSplitDetails = [
            {
              user_id: otherId,
              id: otherId,
              owed_amount: numAmount,
              split_method: 'EQUAL',
            },
          ];
        }
      } else if (participants.length > 0) {
        effectiveSplitDetails = participants.map((p) => ({
          user_id: String(p.id || p.user_id),
          id: String(p.id || p.user_id),
          owed_amount: numAmount / participants.length,
          split_method: 'EQUAL',
        }));
      }
    } else {
      effectiveSplitDetails = effectiveSplitDetails.map((s) => ({
        ...s,
        user_id:
          s.user_id === 'me' || (currentUserId && s.user_id === currentUserId)
            ? authUserId
            : s.user_id,
        id: s.id === 'me' || (currentUserId && s.id === currentUserId) ? authUserId : s.id,
      }));
    }

    let financialSplits: ReturnType<typeof buildFinancialSplits>;
    try {
      financialSplits = buildFinancialSplits({
        amount: numAmount,
        currency,
        participants,
        currentUserId: authUserId,
        paidBy: effectivePaidBy,
        paidMethod,
        splitDetails: effectiveSplitDetails,
        splitMethod,
        transactionType,
      });
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Invalid transaction split');
      return;
    }

    setFieldErrors({});
    saveInFlight.current = true;
    setIsUploading(true);

    try {
      const uploadedIds: string[] = [];
      for (const att of attachments) {
        assertCurrentSession(saveSession);
        if (att.id || att.attachment_id) {
          uploadedIds.push(att.id || att.attachment_id || '');
        } else {
          try {
            const uploadRes = await uploadImage({
              fileUri: att.uri,
              entity_type: FileCategory.RECEIPT,
              related_entity_id: '',
            });
            const attId = 'attachment_id' in uploadRes ? uploadRes.attachment_id : uploadRes.id;
            if (attId) uploadedIds.push(attId);
          } catch (uploadErr) {
            if (isCancel(uploadErr)) return;
            logger.error('[handleSave] Failed to upload attachment:', att.uri, uploadErr);
            toast.error('Failed to upload some receipt images');
            setIsUploading(false);
            return;
          }
        }
      }

      assertCurrentSession(saveSession);
      let resolvedPayloadGroupId: string | null = null;
      if (isFriendContext) {
        if ('friend_group_id' in selectedContext && selectedContext.friend_group_id) {
          resolvedPayloadGroupId = selectedContext.friend_group_id;
        } else {
          const friendUserId = String(selectedContext.id);
          const matchedFriend = friends.find(
            (f) =>
              String(f.id).toLowerCase() === friendUserId.toLowerCase() ||
              f.friend_group_id === friendUserId
          );
          if (matchedFriend?.friend_group_id) {
            resolvedPayloadGroupId = matchedFriend.friend_group_id;
          } else {
            const matchedGroup = groupsList.find((g) => {
              if (g.group_type !== 'FRIEND') return false;
              return (
                g.id === friendUserId ||
                g.members?.some(
                  (m) => String(m.user_id).toLowerCase() === friendUserId.toLowerCase()
                )
              );
            });
            resolvedPayloadGroupId = matchedGroup?.id || selectedContext.id;
          }
        }
      } else {
        resolvedPayloadGroupId = selectedContext.id;
      }

      const payload: TransactionMutationPayload = {
        title: description.trim(),
        description: notes.trim() || undefined,
        group_id: resolvedPayloadGroupId || null,
        amount: numAmount,
        currency,
        category:
          category?.name ||
          (transactionType === 'SETTLEMENT'
            ? isFriendContext
              ? 'Friend Payment'
              : 'Payment'
            : 'Other'),
        date: selectedDate,
        paid_by: financialSplits.paid_by,
        split_details: financialSplits.split_details,
        transaction_type: transactionType,
        payment_method: paymentMethod,
        attachment_ids: uploadedIds,
        source: isOcrSource ? 'OCR_PARSER' : source || 'MANUAL',
      };

      const rawRes = transactionId
        ? await updateTransaction(payload)
        : await saveTransaction(payload);

      assertCurrentSession(saveSession);
      const res: TransactionItem =
        rawRes && typeof rawRes === 'object' && 'data' in rawRes && rawRes.data?.id
          ? rawRes.data
          : (rawRes as TransactionItem);

      if (res && res.id) {
        if (reminderId) {
          try {
            await updateDebtReminderMutation.mutateAsync({
              reminderId,
              status: 'PAID',
              settled_amount: numAmount,
            });
          } catch (reminderErr) {
            logger.error('[handleSave] Failed updating debt reminder status:', reminderErr);
          }
        }

        assertCurrentSession(saveSession);
        if (uploadedIds.length > 0) {
          try {
            await Promise.all(
              uploadedIds.map((attId) =>
                completeUpload(attId, res.id).catch((err) =>
                  logger.error(`Failed to complete upload for ${attId}:`, err)
                )
              )
            );
          } catch (completeErr) {
            logger.error('Failed completing some uploads:', completeErr);
          }
        }

        assertCurrentSession(saveSession);
        const resolvedGroupType =
          'group_type' in selectedContext ? (selectedContext.group_type as string) : 'FRIEND';
        const normalizedAuth = authUserId.toLowerCase();

        let resolvedFriendId: string | null = null;
        if (isFriendContext) {
          const rawId = String(selectedContext.id);
          const fGroupId =
            resolvedPayloadGroupId ||
            ('friend_group_id' in selectedContext ? selectedContext.friend_group_id : undefined);
          if (
            rawId &&
            rawId !== fGroupId &&
            rawId.toLowerCase() !== normalizedAuth &&
            rawId !== 'me'
          ) {
            resolvedFriendId = rawId;
          } else {
            const membersList = (selectedContext as GroupItem).members || groupDetails?.members;
            const otherMember = findOtherGroupMember(membersList, normalizedAuth);
            if (otherMember?.user_id) {
              resolvedFriendId = String(otherMember.user_id);
            } else if (fGroupId) {
              const matchedFriend = friends.find((f) => f.friend_group_id === fGroupId);
              if (matchedFriend?.id) resolvedFriendId = String(matchedFriend.id);
            }
          }
        }

        if (transactionType === 'SETTLEMENT') {
          useCelebrationStore.getState().triggerCelebration('Debt Settled Successfully!');
        }

        if (transactionId) {
          const updatedTx = (res?.id ? res : { ...payload, id: transactionId }) as TransactionItem;
          onTransactionSaved({
            transaction: updatedTx,
            groupId: resolvedPayloadGroupId || groupId || null,
            groupType: resolvedGroupType,
            friendId: resolvedFriendId,
            action: 'update',
          });
          handleBack();
        } else {
          queryClient.setQueryData(transactionDetailsQueryKeys.detail(res.id), res);
          onTransactionSaved({
            transaction: res,
            groupId: resolvedPayloadGroupId || groupId || null,
            groupType: resolvedGroupType,
            friendId: resolvedFriendId,
            action: 'add',
          });
          router.replace(
            routes.transaction.detail(res.id, {
              groupId: resolvedPayloadGroupId || groupId || undefined,
            })
          );
        }
      } else {
        handleBack();
      }
    } catch (err: unknown) {
      if (isCancel(err)) return;
      logger.error('Failed to save transaction:', err);
      toast.error((err as Error)?.message || 'Failed to save transaction. Please try again.');
    } finally {
      saveInFlight.current = false;
      setIsUploading(false);
    }
  }, [
    isSaving,
    isUploading,
    description,
    amount,
    selectedContext,
    groupDetails,
    isGroupDetailsLoading,
    participants,
    isFriendContext,
    getAuthUserId,
    paidBy,
    currentUserId,
    splitDetails,
    transactionType,
    paidMethod,
    splitMethod,
    attachments,
    uploadImage,
    friends,
    groupsList,
    notes,
    category,
    selectedDate,
    paymentMethod,
    isOcrSource,
    source,
    transactionId,
    updateTransaction,
    saveTransaction,
    reminderId,
    updateDebtReminderMutation,
    completeUpload,
    onTransactionSaved,
    groupId,
    handleBack,
    queryClient,
    router,
    setFieldErrors,
  ]);

  return {
    isSaving,
    isUploading,
    handleSave,
  };
}
