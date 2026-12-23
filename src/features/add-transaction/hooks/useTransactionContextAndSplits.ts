import { MutableRefObject, useCallback, useEffect, useMemo, useRef } from 'react';
import { Keyboard } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/core/constants/queryKeys';
import { FriendItem } from '@/features/friends/types';
import { GroupDetailResponse, GroupItem, MyGroupItem } from '@/features/groups/types';
import { useGroupDetailsQuery } from '@/features/group-details/hooks/useGroupDetails';
import { ScannedData } from '@/features/ocr/store/useOcrStore';

import { TransactionType } from '../constants';
import {
  PaidByItem,
  PaidMethod,
  SelectedContextType,
  SplitDetailItem,
  SplitMethod,
} from '../types';
import {
  buildFriendContextFromGroup,
  buildParticipantsList,
  buildSinglePayer,
  buildTwoPersonEqualSplit,
  extractAvatarUrl,
  findOtherGroupMember,
  isFriendContextType,
  resolveContextDisplay,
} from '../utils/contextResolver';
import {
  buildContextSelectionState,
  buildEqualGroupSplits,
  buildSettlementSplit,
  recalculatePaidByAmounts,
  recalculateSplitAmounts,
  resolveAvailableTransactionTypes,
  resolveFriendIdFromContext,
  resolvePayerDisplayName,
  resolveRouteSyncDefaultTransactionType,
  resolveSplitDisplayLabel,
} from '../utils/splitStateHelpers';

interface UseTransactionContextAndSplitsParams {
  transactionId?: string;
  groupId?: string;
  initialGroupType?: string;
  friendId?: string;
  payerId?: string;
  initialAmount?: string;
  initialTxnType?: string;
  isInitialized: boolean;
  hydratedTransactionType?: string | null;
  isTransactionLoading: boolean;
  scannedData: ScannedData | null;
  pendingOcrType: MutableRefObject<'CREDIT' | 'DEBIT' | 'UNKNOWN'>;
  currentUserId: string;
  getAuthUserId: () => string;
  userName?: string | null;
  friends: FriendItem[];
  groupsList: MyGroupItem[];
  amount: string;
  transactionType: string;
  selectedContext: SelectedContextType | null;
  paidBy: PaidByItem[];
  paidMethod: PaidMethod;
  splitDetails: SplitDetailItem[];
  splitMethod: SplitMethod;
  setSelectedContext: React.Dispatch<React.SetStateAction<SelectedContextType | null>>;
  setIsSelectorOpen: (open: boolean) => void;
  setTransactionType: (type: string) => void;
  setPaidBy: React.Dispatch<React.SetStateAction<PaidByItem[]>>;
  setPaidMethod: (method: PaidMethod) => void;
  setSplitDetails: React.Dispatch<React.SetStateAction<SplitDetailItem[]>>;
  setSplitMethod: (method: SplitMethod) => void;
}

/**
 * Manages target Group/Friend context selection, participant resolution,
 * payer/split auto-sync, and summary display labels.
 */
export function useTransactionContextAndSplits({
  transactionId,
  groupId,
  initialGroupType,
  friendId,
  payerId,
  initialAmount,
  initialTxnType,
  isInitialized,
  hydratedTransactionType,
  isTransactionLoading,
  scannedData,
  pendingOcrType,
  currentUserId,
  getAuthUserId,
  userName,
  friends,
  groupsList,
  amount,
  transactionType,
  selectedContext,
  paidBy,
  paidMethod,
  splitDetails,
  splitMethod,
  setSelectedContext,
  setIsSelectorOpen,
  setTransactionType,
  setPaidBy,
  setPaidMethod,
  setSplitDetails,
  setSplitMethod,
}: UseTransactionContextAndSplitsParams) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const getCachedGroup = useCallback(
    (id: string) => queryClient.getQueryData<GroupDetailResponse>(queryKeys.group(id)),
    [queryClient]
  );

  const {
    data: routeGroupDetails,
    isLoading: isRouteGroupLoading,
    isError: isRouteGroupError,
    error: routeGroupError,
    isRefetching: isRouteGroupRefetching,
    refetch: refetchRouteGroup,
  } = useGroupDetailsQuery(!transactionId && groupId ? groupId : '');

  const contextGroupId = useMemo(() => {
    if (!selectedContext) return '';
    if ('friend_group_id' in selectedContext && selectedContext.friend_group_id) {
      return selectedContext.friend_group_id;
    }
    return selectedContext.id;
  }, [selectedContext]);

  const { data: groupDetails, isLoading: isGroupDetailsLoading } =
    useGroupDetailsQuery(contextGroupId);

  const latestFriendsRef = useRef(friends);
  latestFriendsRef.current = friends;

  // Auto-select context when groupId param is supplied
  useEffect(() => {
    const authUserId = getAuthUserId();
    if (routeGroupDetails && !transactionId) {
      if (routeGroupDetails.group_type === 'FRIEND') {
        const isAlreadySet =
          selectedContext &&
          (('friend_group_id' in selectedContext &&
            selectedContext.friend_group_id === routeGroupDetails.id) ||
            selectedContext.id === routeGroupDetails.id);
        if (!isAlreadySet) {
          setSelectedContext(
            buildFriendContextFromGroup(
              routeGroupDetails,
              latestFriendsRef.current,
              authUserId,
              friendId
            )
          );
          setIsSelectorOpen(false);
        }
      } else if (!selectedContext || selectedContext.id !== routeGroupDetails.id) {
        setSelectedContext(routeGroupDetails as GroupItem);
        setIsSelectorOpen(false);
      }
    } else if (groupId && !transactionId && !selectedContext && groupsList?.length > 0) {
      const match = groupsList.find((g) => g.id === groupId);
      if (match) {
        setSelectedContext(
          match.group_type === 'FRIEND'
            ? buildFriendContextFromGroup(match, latestFriendsRef.current, authUserId, friendId)
            : (match as GroupItem)
        );
        setIsSelectorOpen(false);
      }
    }
  }, [
    routeGroupDetails,
    transactionId,
    groupId,
    friendId,
    groupsList,
    selectedContext,
    getAuthUserId,
    setIsSelectorOpen,
    setSelectedContext,
  ]);

  const selectedContextId = selectedContext?.id || null;
  const selectedContextGroupType = selectedContext?.group_type;
  const hasSelectedContext = Boolean(selectedContext);
  const prevContextIdRef = useRef<string | null>(selectedContextId);
  const hasSyncedEditContextRef = useRef(false);
  const editRecalcBaselineRef = useRef<{
    amount: string;
    paidMethod: PaidMethod;
    splitMethod: SplitMethod;
  } | null>(null);

  useEffect(() => {
    hasSyncedEditContextRef.current = false;
    editRecalcBaselineRef.current = null;
    prevContextIdRef.current = null;
  }, [transactionId]);

  const latestAmountRef = useRef(amount);
  latestAmountRef.current = amount;
  const latestInitialAmountRef = useRef(initialAmount);
  latestInitialAmountRef.current = initialAmount;
  const latestPaidByRef = useRef(paidBy);
  latestPaidByRef.current = paidBy;
  const latestGroupMembersRef = useRef(groupDetails?.members);
  latestGroupMembersRef.current = groupDetails?.members;
  const latestUserNameRef = useRef(userName);
  latestUserNameRef.current = userName;

  // Reset methods & default transaction type when context ID changes (skipping initial edit hydration)
  useEffect(() => {
    if (transactionId) {
      if (!isInitialized) return;
      if (!hasSyncedEditContextRef.current) {
        hasSyncedEditContextRef.current = true;
        prevContextIdRef.current = selectedContextId;
        return;
      }
    }

    if (prevContextIdRef.current === selectedContextId) return;
    prevContextIdRef.current = selectedContextId;

    setPaidMethod('FULL');
    setSplitMethod('EQUAL');

    const isOcrCredit = pendingOcrType.current === 'CREDIT' || scannedData?.type === 'CREDIT';
    const defaultType = resolveRouteSyncDefaultTransactionType({
      groupId,
      initialTxnType,
      selectedContextGroupType,
      hasSelectedContext,
      isOcrCredit,
    });
    setTransactionType(defaultType);
  }, [
    groupId,
    selectedContextId,
    selectedContextGroupType,
    hasSelectedContext,
    transactionId,
    isInitialized,
    initialTxnType,
    scannedData?.type,
    pendingOcrType,
    setPaidMethod,
    setSplitMethod,
    setTransactionType,
  ]);

  // Reset split state when transactionType or context changes
  useEffect(() => {
    if (transactionId && !isInitialized) return;
    const initAmtVal =
      parseFloat(latestAmountRef.current || latestInitialAmountRef.current || '0') || 0;

    if (!transactionId && selectedContext) {
      const authUserId = getAuthUserId();
      const isFriend = isFriendContextType(selectedContext);
      const friendUserId = resolveFriendIdFromContext(
        selectedContext,
        latestFriendsRef.current,
        latestGroupMembersRef.current,
        authUserId,
        friendId,
        getCachedGroup
      );
      const isOcrCredit = pendingOcrType.current === 'CREDIT' || scannedData?.type === 'CREDIT';

      let selectedPayerId = authUserId;
      const currentPaidBy = latestPaidByRef.current;
      if (payerId && payerId !== 'me' && payerId.toLowerCase() !== authUserId.toLowerCase()) {
        selectedPayerId = payerId;
      } else if (isOcrCredit && friendUserId) {
        selectedPayerId = friendUserId;
      } else if (currentPaidBy.length === 1) {
        const existingPayer = String(currentPaidBy[0].user_id || currentPaidBy[0].id || '');
        if (
          existingPayer &&
          friendUserId &&
          existingPayer.toLowerCase() === friendUserId.toLowerCase()
        ) {
          selectedPayerId = friendUserId;
        }
      }

      setPaidBy(buildSinglePayer(selectedPayerId, initAmtVal));

      if (transactionType === 'SETTLEMENT') {
        const receiverId =
          selectedPayerId.toLowerCase() === authUserId.toLowerCase() ? friendUserId : authUserId;
        setSplitDetails(
          receiverId
            ? buildSettlementSplit(receiverId, selectedContext.name || 'Friend', initAmtVal)
            : []
        );
      } else if (isFriend) {
        const otherFriendId =
          selectedPayerId.toLowerCase() === authUserId.toLowerCase() ? friendUserId : authUserId;
        setSplitDetails(
          otherFriendId && otherFriendId.toLowerCase() !== authUserId.toLowerCase()
            ? buildTwoPersonEqualSplit(
                authUserId,
                latestUserNameRef.current || 'You',
                otherFriendId,
                selectedContext.name || 'Friend',
                initAmtVal
              )
            : []
        );
      } else {
        const cached = getCachedGroup(selectedContext.id);
        const membersList =
          (selectedContext as GroupItem).members ||
          latestGroupMembersRef.current ||
          cached?.members;
        setSplitDetails(buildEqualGroupSplits(membersList, authUserId, initAmtVal));
      }
    } else if (!transactionId) {
      setPaidBy((prev) => (prev.length === 0 ? prev : []));
      setSplitDetails((prev) => (prev.length === 0 ? prev : []));
    }
  }, [
    transactionType,
    transactionId,
    payerId,
    friendId,
    selectedContext,
    isInitialized,
    getAuthUserId,
    getCachedGroup,
    scannedData?.type,
    pendingOcrType,
    setPaidBy,
    setSplitDetails,
  ]);

  // Keep payer & split amounts synced when total amount or split/paid methods change
  useEffect(() => {
    if (transactionId) {
      if (!isInitialized) return;
      const baseline = editRecalcBaselineRef.current;
      if (!baseline) {
        editRecalcBaselineRef.current = { amount, paidMethod, splitMethod };
        return;
      }
      if (
        baseline.amount === amount &&
        baseline.paidMethod === paidMethod &&
        baseline.splitMethod === splitMethod
      ) {
        return;
      }
      editRecalcBaselineRef.current = { amount, paidMethod, splitMethod };
    }

    const numAmount = parseFloat(amount) || 0;
    if (paidBy.length > 0) {
      setPaidBy((prev) => recalculatePaidByAmounts(prev, paidMethod, numAmount));
    }
    if (splitDetails.length > 0) {
      setSplitDetails((prev) => recalculateSplitAmounts(prev, splitMethod, numAmount));
    }
  }, [
    amount,
    paidMethod,
    splitMethod,
    transactionType,
    isInitialized,
    transactionId,
    paidBy.length,
    splitDetails.length,
    setPaidBy,
    setSplitDetails,
  ]);

  const participants = useMemo(
    () =>
      buildParticipantsList(
        selectedContext,
        groupDetails,
        getAuthUserId(),
        friends,
        getCachedGroup
      ),
    [selectedContext, groupDetails, getAuthUserId, friends, getCachedGroup]
  );

  // Sync splitDetails & selectedContext when full group details finish fetching
  useEffect(() => {
    if (!groupDetails || !hasSelectedContext || transactionId) return;

    const authUserId = getAuthUserId();
    const numAmount =
      parseFloat(latestAmountRef.current || latestInitialAmountRef.current || '0') || 0;
    const isFriend = isFriendContextType(selectedContext);

    if (isFriend && groupDetails.members && groupDetails.members.length > 0) {
      const other = findOtherGroupMember(groupDetails.members, authUserId);
      if (other?.user_id) {
        const realFriendId = String(other.user_id);
        const currentContextId = String(selectedContextId || '');

        if (
          !currentContextId ||
          currentContextId === groupDetails.id ||
          currentContextId.toLowerCase() === authUserId.toLowerCase()
        ) {
          setSelectedContext((prev) =>
            prev
              ? ({
                  ...prev,
                  id: realFriendId,
                  name: other.name || prev.name || 'Friend',
                  avatar:
                    extractAvatarUrl(other.avatar) ||
                    (typeof prev.avatar === 'string' ? prev.avatar : undefined),
                  phone: other.phone_number || ('phone' in prev ? prev.phone : ''),
                  friend_group_id: groupDetails.id,
                  group_type: 'FRIEND' as const,
                } as SelectedContextType)
              : null
          );
        }

        setPaidBy((prev) => {
          if (!prev.length) return buildSinglePayer(authUserId, numAmount);
          return prev.map((p) => {
            const rawId = String(p.user_id || p.id || '');
            return !rawId || rawId === groupDetails.id
              ? { ...p, user_id: authUserId, id: authUserId }
              : p;
          });
        });

        setSplitDetails((prev) => {
          if (prev.length === 0 || prev.some((s) => !s.user_id || s.user_id === groupDetails.id)) {
            if (transactionType === 'SETTLEMENT') {
              return buildSettlementSplit(realFriendId, other.name || 'Friend', numAmount);
            }
            return buildTwoPersonEqualSplit(
              authUserId,
              latestUserNameRef.current || 'You',
              realFriendId,
              other.name || 'Friend',
              numAmount
            );
          }
          return prev;
        });
      }
    } else if (!isFriend && groupDetails.members && groupDetails.members.length > 0) {
      setSplitDetails((prev) =>
        prev.length === 0
          ? buildEqualGroupSplits(groupDetails.members, authUserId, numAmount)
          : prev
      );
    }
  }, [
    groupDetails,
    selectedContext,
    selectedContextId,
    hasSelectedContext,
    transactionType,
    transactionId,
    getAuthUserId,
    setPaidBy,
    setSelectedContext,
    setSplitDetails,
  ]);

  const payerName = useMemo(
    () =>
      resolvePayerDisplayName(paidBy, participants, currentUserId, selectedContext, groupDetails),
    [paidBy, participants, currentUserId, selectedContext, groupDetails]
  );

  const splitLabel = useMemo(
    () =>
      resolveSplitDisplayLabel(
        transactionType,
        splitDetails,
        paidBy,
        participants,
        currentUserId,
        splitMethod,
        selectedContext,
        groupDetails
      ),
    [
      transactionType,
      splitDetails,
      paidBy,
      participants,
      currentUserId,
      splitMethod,
      selectedContext,
      groupDetails,
    ]
  );

  const handleClearContext = useCallback(() => {
    Keyboard.dismiss();
    setSelectedContext(null);
    setIsSelectorOpen(true);
    router.setParams({
      groupId: '',
      friendId: '',
      payerId: '',
      amount: '',
      transactionType: '',
      description: '',
    });
  }, [router, setIsSelectorOpen, setSelectedContext]);

  const handleSelectContext = useCallback(
    (ctx: SelectedContextType) => {
      setPaidMethod('FULL');
      setSplitMethod('EQUAL');

      const isOcrCredit = pendingOcrType.current === 'CREDIT' || scannedData?.type === 'CREDIT';
      const result = buildContextSelectionState({
        ctx,
        friends,
        getCachedGroup,
        myId: getAuthUserId(),
        userName,
        amountStr: amount,
        initialAmount,
        initialTxnType,
        isCredit: isOcrCredit,
      });

      prevContextIdRef.current = result.context.id || null;
      setSelectedContext(result.context);
      setTransactionType(result.transactionType);
      setPaidBy(result.paidBy);
      setSplitDetails(result.splitDetails);
      setIsSelectorOpen(false);
    },
    [
      amount,
      friends,
      getAuthUserId,
      getCachedGroup,
      initialAmount,
      initialTxnType,
      pendingOcrType,
      scannedData?.type,
      setIsSelectorOpen,
      setPaidBy,
      setPaidMethod,
      setSelectedContext,
      setSplitDetails,
      setSplitMethod,
      setTransactionType,
      userName,
    ]
  );

  const groupType =
    selectedContext?.group_type || initialGroupType || (selectedContext ? 'FRIEND' : 'SHARED');
  const groupDetailsMembersLen = groupDetails?.members?.length ?? 0;
  const participantsCount = participants.length;

  const preservedTypeForEdit =
    transactionId && hydratedTransactionType ? hydratedTransactionType : undefined;

  const availableTypes = useMemo(
    () =>
      resolveAvailableTransactionTypes(
        groupType,
        selectedContext,
        groupDetails?.total_members,
        groupDetailsMembersLen,
        participantsCount,
        preservedTypeForEdit
      ),
    [
      groupType,
      selectedContext,
      groupDetails?.total_members,
      groupDetailsMembersLen,
      participantsCount,
      preservedTypeForEdit,
    ]
  );

  const allowedTransactionTypes = useMemo(
    () => availableTypes.map((t) => t.value as TransactionType),
    [availableTypes]
  );

  const isTypesLoading = Boolean(
    (transactionId && (isTransactionLoading || !isInitialized)) ||
    (!transactionId && groupId && !selectedContext && isRouteGroupLoading)
  );

  useEffect(() => {
    if (isTypesLoading || (transactionId && (!isInitialized || isGroupDetailsLoading))) return;
    if (availableTypes.length > 0 && !availableTypes.find((t) => t.value === transactionType)) {
      setTransactionType(availableTypes[0].value);
    }
  }, [
    availableTypes,
    transactionType,
    transactionId,
    isInitialized,
    isTypesLoading,
    isGroupDetailsLoading,
    setTransactionType,
  ]);

  const contextDisplay = useMemo(
    () => resolveContextDisplay(selectedContext, groupDetails, currentUserId, friends),
    [selectedContext, groupDetails, currentUserId, friends]
  );

  const handleSelectTransactionType = useCallback(
    (newType: string) => {
      setTransactionType(newType);
      const numAmount = parseFloat(amount) || 0;
      const authUserId = getAuthUserId();
      const isFriend = isFriendContextType(selectedContext);

      if (newType === 'SETTLEMENT') {
        const isOcrCredit = pendingOcrType.current === 'CREDIT' || scannedData?.type === 'CREDIT';
        const other = participants.find(
          (p) => String(p.id || p.user_id).toLowerCase() !== authUserId.toLowerCase()
        );
        const friendUserId = other ? String(other.id || other.user_id) : '';

        let currentPayerId =
          paidBy.length === 1 ? String(paidBy[0].user_id || paidBy[0].id) : authUserId;
        if (isOcrCredit && friendUserId) currentPayerId = friendUserId;

        setPaidBy([{ user_id: currentPayerId, amount: numAmount }]);
        setPaidMethod('FULL');

        const receiver = participants.find(
          (p) => String(p.id || p.user_id).toLowerCase() !== currentPayerId.toLowerCase()
        );
        if (receiver) {
          setSplitDetails(
            buildSettlementSplit(
              String(receiver.id || receiver.user_id),
              receiver.name || undefined,
              numAmount
            )
          );
        }
      } else if (transactionId && isFriend && splitDetails.length <= 1) {
        const other = participants.find(
          (p) => String(p.id || p.user_id).toLowerCase() !== authUserId.toLowerCase()
        );
        if (other) {
          const otherId = String(other.id || other.user_id);
          setSplitMethod('EQUAL');
          setSplitDetails(
            buildTwoPersonEqualSplit(
              authUserId,
              latestUserNameRef.current || 'You',
              otherId,
              other.name || selectedContext?.name || 'Friend',
              numAmount
            )
          );
        }
      }
    },
    [
      amount,
      scannedData?.type,
      getAuthUserId,
      participants,
      paidBy,
      pendingOcrType,
      selectedContext,
      splitDetails.length,
      transactionId,
      setPaidBy,
      setPaidMethod,
      setSplitDetails,
      setSplitMethod,
      setTransactionType,
    ]
  );

  return {
    groupDetails,
    isGroupDetailsLoading,
    isRouteGroupError,
    routeGroupError,
    isRouteGroupRefetching,
    refetchRouteGroup,
    groupType,
    participants,
    payerName,
    splitLabel,
    contextDisplay,
    availableTypes,
    allowedTransactionTypes,
    isTypesLoading,
    handleSelectContext,
    handleClearContext,
    handleSelectTransactionType,
  };
}
