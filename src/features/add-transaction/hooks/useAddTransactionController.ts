import { useState, useRef, useMemo, useEffect, useCallback } from 'react';
import { BackHandler } from 'react-native';
import { useRouter, useLocalSearchParams, useNavigation } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { formatISO } from 'date-fns';

import { routes } from '@/core/navigation/routes';
import { VALIDATION_LIMITS } from '@/core/constants/validation.constants';
import { queryKeys } from '@/core/constants/queryKeys';
import { logger } from '@/core/lib/logger';
import { useContacts } from '@/core/hooks/useContacts';
import { useAuthStore } from '@/core/store/auth.store';
import { sanitizeInputText } from '@/utils/inputSanitizer';
import { formatNumber } from '@/utils/formatNumber';
import { useOcrStore } from '@/features/ocr/store/useOcrStore';
import { useMyGroups } from '@/features/groups/hooks/useGroupsList';
import { GroupItem, GroupDetailResponse } from '@/features/groups/types';

import {
  buildFriendContextFromGroup,
  isFriendContextType,
  parseOcrDateToIso,
} from '../utils/contextResolver';
import {
  SelectedContextType,
  PaidByItem,
  SplitDetailItem,
  PaidMethod,
  SplitMethod,
} from '../types';
import { Attachment } from '../components/AttachmentPicker';
import { useTransactionCategoryMatcher } from './useTransactionCategoryMatcher';
import { useTransactionEditHydration } from './useTransactionEditHydration';
import { useAddTransactionOcrAndPrefill } from './useAddTransactionOcrAndPrefill';
import { useTransactionContextAndSplits } from './useTransactionContextAndSplits';
import { useTransactionSubmission } from './useTransactionSubmission';

export interface UseAddTransactionControllerOptions {
  onBackPress?: () => void;
  isActive?: boolean;
  onSelectorStateChange?: (isOpen: boolean) => void;
}

/**
 * Coordinates the Add / Edit Transaction screen by composing focused sub-hooks
 * for category matching, OCR/reminder prefill, edit hydration, context/split sync,
 * and submission.
 */
export function useAddTransactionController({
  onBackPress,
  isActive = true,
  onSelectorStateChange,
}: UseAddTransactionControllerOptions) {
  const router = useRouter();
  const navigation = useNavigation();
  const queryClient = useQueryClient();
  const rawParams = useLocalSearchParams<{
    transactionId?: string;
    groupId?: string;
    groupType?: string;
    payerId?: string;
    friendId?: string;
    reminderId?: string;
    source?: string;
    amount?: string;
    initialAmount?: string;
    transactionType?: string;
    description?: string;
    title?: string;
  }>();

  const transactionId = rawParams.transactionId;
  const groupId = rawParams.groupId;
  const payerId = rawParams.payerId;
  const friendId = rawParams.friendId;
  const reminderId = rawParams.reminderId;
  const source = rawParams.source;
  const initialAmount = rawParams.amount || rawParams.initialAmount;
  const initialTxnType = rawParams.transactionType;
  const initialDescription = rawParams.description || rawParams.title;

  const isOcrSource = source === 'ocr' || source === 'OCR_PARSER';
  const [isSelectorOpen, setIsSelectorOpen] = useState(!isOcrSource && !groupId && !transactionId);

  useEffect(() => {
    onSelectorStateChange?.(isSelectorOpen);
  }, [isSelectorOpen, onSelectorStateChange]);

  const { user } = useAuthStore();
  const currentUserId = user?.id ? String(user.id) : 'me';

  const getAuthUserId = useCallback(
    () =>
      user?.id
        ? String(user.id)
        : useAuthStore.getState().user?.id
          ? String(useAuthStore.getState().user?.id)
          : currentUserId,
    [user?.id, currentUserId]
  );

  const { scannedData, clearScannedData } = useOcrStore();
  const { friends, isLoadingFriends } = useContacts();
  const { groupsList, isLoading: isLoadingGroups } = useMyGroups();

  const initialGroupType =
    rawParams.groupType ||
    (() => {
      if (groupId) {
        const cached = queryClient.getQueryData<GroupDetailResponse>(queryKeys.group(groupId));
        if (cached?.group_type) return cached.group_type;
        const match = groupsList?.find((g) => g.id === groupId);
        if (match?.group_type) return match.group_type;
      }
      return undefined;
    })();

  const [selectedContext, setSelectedContext] = useState<SelectedContextType | null>(() => {
    if (groupId && !transactionId) {
      const authUserId = getAuthUserId();
      const cached = queryClient.getQueryData<GroupDetailResponse>(queryKeys.group(groupId));
      if (cached) {
        return cached.group_type === 'FRIEND'
          ? buildFriendContextFromGroup(cached, friends, authUserId, friendId)
          : (cached as GroupItem);
      }
      const match = groupsList?.find((g) => g.id === groupId);
      if (match) {
        return match.group_type === 'FRIEND'
          ? buildFriendContextFromGroup(match, friends, authUserId, friendId)
          : (match as GroupItem);
      }
    }
    return null;
  });

  const isFriendContext = isFriendContextType(selectedContext);

  // Core Form State
  const [description, setDescription] = useState(
    initialDescription || scannedData?.merchantName || ''
  );
  const [amount, setAmount] = useState(initialAmount || scannedData?.amount || '');
  const [fieldErrors, setFieldErrors] = useState<{
    amount?: boolean;
    description?: boolean;
    context?: boolean;
  }>({});

  let initialTxnTypeToSet = initialTxnType;
  if (transactionId) {
    initialTxnTypeToSet = 'EXPENSE';
  } else if (!initialTxnTypeToSet) {
    const effectiveGroupType = initialGroupType || selectedContext?.group_type;
    if (effectiveGroupType === 'FRIEND' || friendId) {
      initialTxnTypeToSet = 'SETTLEMENT';
    } else if (scannedData?.type === 'CREDIT') {
      initialTxnTypeToSet = 'INCOME';
    } else {
      initialTxnTypeToSet = 'EXPENSE';
    }
  }

  const [transactionType, setTransactionType] = useState(initialTxnTypeToSet);
  const [paymentMethod, setPaymentMethod] = useState(user?.preferences?.payment_method || 'UPI');
  const [paidBy, setPaidBy] = useState<PaidByItem[]>([]);
  const [paidMethod, setPaidMethod] = useState<PaidMethod>('FULL');
  const [splitDetails, setSplitDetails] = useState<SplitDetailItem[]>([]);
  const [splitMethod, setSplitMethod] = useState<SplitMethod>('EQUAL');

  const initialDate = parseOcrDateToIso(scannedData?.date) || formatISO(new Date());
  const [selectedDate, setSelectedDate] = useState(initialDate);

  const initialAttachments: Attachment[] = scannedData?.imageUri
    ? [{ uri: scannedData.imageUri, type: 'image' }]
    : [];
  const [attachments, setAttachments] = useState<Attachment[]>(initialAttachments);

  const initialNotes =
    scannedData?.notes || (scannedData?.upiRef ? `UPI Ref: ${scannedData.upiRef}` : '');
  const [notes, setNotes] = useState(initialNotes);

  // UI & Modal Controls
  const [isDatePickerVisible, setDatePickerVisible] = useState(false);
  const [isSplitModalVisible, setIsSplitModalVisible] = useState(false);
  const typeSheetRef = useRef<BottomSheetModal>(null);
  const methodSheetRef = useRef<BottomSheetModal>(null);

  // 1. Category Matcher
  const {
    category,
    setCategory,
    categoriesList,
    isCategoryManuallySelected,
    isCategoryModalVisible,
    setCategoryModalVisible,
    handleCategorySelect,
    handleCloseCategoryModal,
  } = useTransactionCategoryMatcher({
    description,
    transactionType,
    isFriendContext,
  });

  // 2. OCR & Debt Reminder Prefill
  const { pendingOcrType, isOcrApplied } = useAddTransactionOcrAndPrefill({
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
  });

  // 3. Edit Mode Hydration
  const {
    isInitialized,
    hydratedTransactionType,
    isTransactionLoading,
    isTransactionError,
    transactionError,
    isTransactionRefetching,
    refetchTransaction,
  } = useTransactionEditHydration({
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
  });

  // 4. Context Selection, Participants & Payer/Split Sync
  const {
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
  } = useTransactionContextAndSplits({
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
    userName: user?.name,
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
  });

  // Reset form when leaving screen (!isActive) so re-entering starts clean
  useEffect(() => {
    if (!isActive && !transactionId) {
      if (!isOcrSource) setIsSelectorOpen(true);
      isOcrApplied.current = false;
      isCategoryManuallySelected.current = false;
      setSelectedContext(null);
      setAmount('');
      setDescription('');
      setFieldErrors({});
      setCategory(null);
      setAttachments([]);
      setNotes('');
      setPaidBy([]);
      setSplitDetails([]);
    }
  }, [isActive, isOcrSource, transactionId, isOcrApplied, isCategoryManuallySelected, setCategory]);

  // Sync incoming navigation parameters when screen becomes active
  useEffect(() => {
    if (isActive && !transactionId) {
      if (initialAmount) setAmount(initialAmount);
      if (initialDescription) setDescription(initialDescription);
      if (initialTxnType) setTransactionType(initialTxnType);
      if (groupId) setIsSelectorOpen(false);
    }
  }, [isActive, transactionId, initialAmount, initialDescription, initialTxnType, groupId]);

  // Formatted display amount & 9-digit lock
  const displayAmount = useMemo(() => {
    if (!amount) return '';
    const [intPart, decPart] = amount.split('.');
    const formattedInt = intPart ? formatNumber(intPart) : decPart !== undefined ? '0' : '';
    return decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt;
  }, [amount]);

  const amountMaxLength = useMemo(() => {
    if (amount.includes('.')) return displayAmount.indexOf('.') + 3;
    const intLength = amount.split('.')[0].length;
    return intLength >= 9 ? displayAmount.length : 15;
  }, [amount, displayAmount]);

  const handleAmountChange = useCallback((text: string) => {
    setFieldErrors((prev) => (prev.amount ? { ...prev, amount: false } : prev));
    let cleaned = text.replace(/[^0-9.]/g, '');
    const parts = cleaned.split('.');
    if (parts.length > 2) cleaned = parts[0] + '.' + parts.slice(1).join('');

    const updatedParts = cleaned.split('.');
    const intPart = (updatedParts[0] || '').slice(0, 9);
    const decPart = updatedParts.length > 1 ? updatedParts[1].slice(0, 2) : undefined;

    setAmount(decPart !== undefined ? `${intPart}.${decPart}` : intPart);
  }, []);

  const handleAmountBlur = useCallback(() => {
    if (!amount) return;
    const num = parseFloat(amount);
    if (!isNaN(num)) setAmount(String(num));
  }, [amount]);

  const handleDescriptionChange = useCallback((text: string) => {
    setFieldErrors((prev) => (prev.description ? { ...prev, description: false } : prev));
    const sanitized = sanitizeInputText(text);
    setDescription(sanitized.slice(0, VALIDATION_LIMITS.MAX_TRANSACTION_TITLE_LENGTH));
  }, []);

  useEffect(() => {
    if (selectedContext && fieldErrors.context) {
      setFieldErrors((prev) => ({ ...prev, context: false }));
    }
  }, [selectedContext, fieldErrors.context]);

  const handleNotesChange = useCallback((text: string) => {
    const sanitized = sanitizeInputText(text);
    setNotes(sanitized.slice(0, VALIDATION_LIMITS.MAX_TRANSACTION_NOTES_LENGTH));
  }, []);

  const handleBack = useCallback(() => {
    if (onBackPress) {
      onBackPress();
      return;
    }

    if (source === 'OCR_PARSER' || Boolean(scannedData)) {
      clearScannedData();
      router.replace(routes.tabs.home);
      return;
    }

    const navState = navigation.getState();
    const canLocalGoBack = Boolean(navigation.canGoBack() && navState && navState.index > 0);
    if (canLocalGoBack) {
      try {
        navigation.goBack();
      } catch (err) {
        logger.warn('[AddTransactionScreen] navigation.goBack() failed, navigating home:', err);
        router.replace(routes.tabs.home);
      }
    } else {
      router.replace(routes.tabs.home);
    }
  }, [onBackPress, source, scannedData, clearScannedData, navigation, router]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      handleBack();
      return true;
    });
    return () => subscription.remove();
  }, [handleBack]);

  // 5. Validation, Attachment Uploads & Mutation Submission
  const { isSaving, isUploading, handleSave } = useTransactionSubmission({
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
  });

  const handleApplySingleDate = useCallback(
    (date: Date) => {
      const newDate = new Date(date);
      const current = new Date(selectedDate);
      const now = new Date();
      const hasTime = current.getHours() !== 0 || current.getMinutes() !== 0;
      const hours = hasTime ? current.getHours() : now.getHours();
      const minutes = hasTime ? current.getMinutes() : now.getMinutes();
      const seconds = current.getSeconds() !== 0 ? current.getSeconds() : now.getSeconds();
      newDate.setHours(hours, minutes, seconds);
      setSelectedDate(formatISO(newDate));
    },
    [selectedDate]
  );

  const handleAddAttachment = useCallback((att: Attachment) => {
    setAttachments((prev) => [...prev, att]);
  }, []);

  const handleRemoveAttachment = useCallback((index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const initialLoadError = Boolean(
    (transactionId && isTransactionError && !isInitialized) ||
    (!transactionId && groupId && !selectedContext && isRouteGroupError)
  );
  const initialLoadErrorMessage =
    transactionError?.message ||
    routeGroupError?.message ||
    'Unable to load details. Please try again.';
  const isRetryingInitialLoad = Boolean(isTransactionRefetching || isRouteGroupRefetching);
  const retryInitialLoad = useCallback(() => {
    if (transactionId) {
      void refetchTransaction();
    } else if (groupId) {
      void refetchRouteGroup();
    }
  }, [groupId, refetchRouteGroup, refetchTransaction, transactionId]);

  return {
    transactionId,
    groupId,
    groupType,
    initialAmount,
    initialDescription,
    isSelectorOpen,
    setIsSelectorOpen,
    isTransactionLoading,
    isInitialized,
    initialLoadError,
    initialLoadErrorMessage,
    isRetryingInitialLoad,
    retryInitialLoad,
    isSaving,
    isUploading,
    isTypesLoading,
    currentUserId,

    selectedContext,
    contextDisplay,
    groupDetails,
    participants,
    amount,
    displayAmount,
    amountMaxLength,
    setAmount,
    description,
    setDescription,
    notes,
    category,
    categoriesList,
    fieldErrors,
    transactionType,
    setTransactionType,
    availableTypes,
    allowedTransactionTypes,
    paymentMethod,
    setPaymentMethod,
    selectedDate,
    attachments,
    paidBy,
    setPaidBy,
    paidMethod,
    setPaidMethod,
    splitDetails,
    setSplitDetails,
    splitMethod,
    setSplitMethod,
    payerName,
    splitLabel,

    typeSheetRef,
    methodSheetRef,
    isCategoryModalVisible,
    setCategoryModalVisible,
    isDatePickerVisible,
    setDatePickerVisible,
    isSplitModalVisible,
    setIsSplitModalVisible,

    handleBack,
    handleSave,
    handleClearContext,
    handleSelectContext,
    handleAmountChange,
    handleAmountBlur,
    handleDescriptionChange,
    handleNotesChange,
    handleSelectTransactionType,
    handleCategorySelect,
    handleCloseCategoryModal,
    handleApplySingleDate,
    handleAddAttachment,
    handleRemoveAttachment,
  };
}
