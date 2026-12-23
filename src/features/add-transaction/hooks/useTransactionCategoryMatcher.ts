import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { queryKeys } from '@/core/constants/queryKeys';
import { useAppQuery } from '@/core/hooks/useAppQuery';
import { useDebounce } from '@/core/hooks/useDebounce';
import { Category, CategoryResponse } from '@/features/category/types';
import { findBestCategoryMatch } from '@/features/category/utils/categoryMatcher';

interface UseTransactionCategoryMatcherParams {
  description: string;
  transactionType: string;
  isFriendContext: boolean;
}

/**
 * Handles category list fetching, debounced on-device auto-category matching,
 * manual-selection locking, and type-change reset.
 */
export function useTransactionCategoryMatcher({
  description,
  transactionType,
  isFriendContext,
}: UseTransactionCategoryMatcherParams) {
  const [category, setCategory] = useState<Category | null>(null);
  const [isCategoryModalVisible, setCategoryModalVisible] = useState(false);
  const isCategoryManuallySelected = useRef(false);

  const debouncedDescription = useDebounce(description, 300);

  const { data: categoriesResponse } = useAppQuery<CategoryResponse>({
    queryKey: queryKeys.categories('ALL', ''),
    endpoint: '/categories',
    policy: 'static',
    apiOptions: { params: { limit: 500 } },
  });

  const categoriesList = useMemo<Category[]>(() => {
    if (!categoriesResponse) return [];
    if (Array.isArray(categoriesResponse)) return categoriesResponse;
    if ('items' in categoriesResponse && Array.isArray(categoriesResponse.items)) {
      return categoriesResponse.items;
    }
    return [];
  }, [categoriesResponse]);

  // Reset incompatible category when switching transaction type
  const prevTxnTypeRef = useRef(transactionType);
  useEffect(() => {
    if (prevTxnTypeRef.current !== transactionType) {
      prevTxnTypeRef.current = transactionType;
      if (
        category &&
        category.transaction_type &&
        category.transaction_type !== 'ALL' &&
        category.transaction_type !== transactionType
      ) {
        setCategory(null);
        isCategoryManuallySelected.current = false;
      }
    }
  }, [transactionType, category]);

  useEffect(() => {
    if (!description || description.trim() === '') {
      isCategoryManuallySelected.current = false;
      if (transactionType !== 'SETTLEMENT') {
        setCategory(null);
      }
    }
  }, [description, transactionType]);

  // Instant on-device auto category matching
  useEffect(() => {
    if (isCategoryManuallySelected.current) return;

    if (transactionType === 'SETTLEMENT') {
      const settleCat = categoriesList.find((c) => {
        const n = c.name.toLowerCase();
        return isFriendContext
          ? n === 'friend payment' || n === 'payment' || n === 'settlement'
          : n === 'payment' || n === 'settlement';
      });
      if (settleCat && settleCat.id !== category?.id) {
        setCategory(settleCat);
      }
      return;
    }

    if (!debouncedDescription || debouncedDescription.trim().length < 2) {
      if (category !== null) setCategory(null);
      return;
    }

    if (categoriesList.length === 0) return;

    const matchedCat = findBestCategoryMatch(debouncedDescription, categoriesList, transactionType);
    if (matchedCat) {
      const isCompatible =
        !matchedCat.transaction_type ||
        matchedCat.transaction_type === 'ALL' ||
        matchedCat.transaction_type.toUpperCase() === transactionType.toUpperCase();

      if (isCompatible && matchedCat.id !== category?.id) {
        setCategory(matchedCat);
      }
    } else if (category !== null && !isCategoryManuallySelected.current) {
      setCategory(null);
    }
  }, [debouncedDescription, categoriesList, transactionType, isFriendContext, category]);

  const handleCategorySelect = useCallback((cat: Category | null) => {
    isCategoryManuallySelected.current = true;
    setCategory(cat);
  }, []);

  const handleCloseCategoryModal = useCallback(() => {
    setCategoryModalVisible(false);
  }, []);

  return {
    category,
    setCategory,
    categoriesList,
    isCategoryManuallySelected,
    isCategoryModalVisible,
    setCategoryModalVisible,
    handleCategorySelect,
    handleCloseCategoryModal,
  };
}
