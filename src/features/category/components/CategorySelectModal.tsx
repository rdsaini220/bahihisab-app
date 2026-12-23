import React, { useCallback, useMemo, useState, useEffect } from 'react';
import { View, Modal, TouchableOpacity, FlatList, Keyboard, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/core/hooks/useTheme';
import { SearchBar } from '@/components/ui/molecules/SearchBar';
import { Text } from '@/components/ui/atoms/Text';
import { Button } from '@/components/ui/atoms/Button';
import { ScreenFooter } from '@/components/ui/templates/ScreenFooter';
import { Badge } from '@/components/ui/atoms/Badge';
import { Spinner } from '@/components/ui/atoms/Spinner';
import { CategoryIcon } from './CategoryIcon';
import { useAppQuery } from '@/core/hooks/useAppQuery';
import { queryKeys } from '@/core/constants/queryKeys';
import { Category, CategoryResponse } from '../types';
import { financeColors } from '@/core/theme/colors';
import { toast } from '@/components/primitives/toast';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GROUP_TRANSACTION_RULES, TransactionType } from '@/features/add-transaction/constants';

interface CategorySelectModalProps {
  isVisible: boolean;
  onClose: () => void;
  selectedValue?: string | null;
  onSelect: (item: Category | null) => void;
  transactionType?: string;
  categoriesList?: Category[];
  onAddNewCategory?: () => void;
  groupType?: string;
  allowedTransactionTypes?: (TransactionType | string)[] | null;
}

const CATEGORY_TABS = [
  { label: 'All', value: 'ALL' },
  { label: 'Expense', value: 'EXPENSE', color: financeColors.expense },
  { label: 'Income', value: 'INCOME', color: financeColors.income },
  { label: 'Investment', value: 'INVESTMENT', color: financeColors.investment },
  { label: 'Settlement', value: 'SETTLEMENT', color: financeColors.settlement },
];

const CategorySelectModalComponent: React.FC<CategorySelectModalProps> = ({
  isVisible,
  onClose,
  selectedValue,
  onSelect,
  transactionType = 'EXPENSE',
  categoriesList: categoriesProp,
  onAddNewCategory,
  groupType,
  allowedTransactionTypes: allowedTypesProp,
}) => {
  const { colors: themeColors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const [searchText, setSearchText] = useState('');

  const allowedTypesKey = useMemo(() => {
    if (!allowedTypesProp) return '';
    return Array.isArray(allowedTypesProp) ? allowedTypesProp.join(',') : String(allowedTypesProp);
  }, [allowedTypesProp]);

  const allowedTransactionTypes = useMemo(() => {
    if (allowedTypesProp) return allowedTypesProp;
    if (!groupType) return null;
    return GROUP_TRANSACTION_RULES[groupType as keyof typeof GROUP_TRANSACTION_RULES] || null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allowedTypesKey, groupType]);

  const visibleTabs = useMemo(() => {
    if (!allowedTransactionTypes) return CATEGORY_TABS;
    return CATEGORY_TABS.filter(
      (tab) => tab.value === 'ALL' || allowedTransactionTypes.includes(tab.value as TransactionType)
    );
  }, [allowedTransactionTypes]);

  const [selectedTab, setSelectedTab] = useState<string>(() => {
    if (
      transactionType &&
      (!allowedTransactionTypes ||
        allowedTransactionTypes.includes(transactionType as TransactionType))
    ) {
      return transactionType;
    }
    return 'ALL';
  });

  // Sync tab with incoming transaction type
  useEffect(() => {
    if (!transactionType) return;
    const targetTab =
      !allowedTransactionTypes ||
      allowedTransactionTypes.includes(transactionType as TransactionType)
        ? transactionType
        : 'ALL';

    setSelectedTab((prev) => (prev !== targetTab ? targetTab : prev));
  }, [transactionType, allowedTypesKey, allowedTransactionTypes]);

  // 1. One-time fetch for all categories (cached via static policy with limit 500)
  const { data: rawCategories, isLoading } = useAppQuery<CategoryResponse>({
    queryKey: queryKeys.categories('ALL', ''),
    endpoint: '/categories',
    policy: 'static',
    apiOptions: { params: { limit: 500 } },
    queryOptions: { enabled: !categoriesProp || categoriesProp.length === 0 },
  });

  const allCategories = useMemo<Category[]>(() => {
    if (categoriesProp && categoriesProp.length > 0) return categoriesProp;
    if (!rawCategories) return [];
    if (Array.isArray(rawCategories)) return rawCategories;
    if ('items' in rawCategories && Array.isArray(rawCategories.items)) {
      return rawCategories.items;
    }
    return [];
  }, [rawCategories, categoriesProp]);

  // 2. 100% Local On-Device Search & Filtering (Zero API latency)
  const filteredListData = useMemo(() => {
    let list = allCategories;

    // Filter by Tab (if not 'ALL')
    if (selectedTab && selectedTab !== 'ALL') {
      const tabMatch = list.filter(
        (c) =>
          !c.transaction_type || c.transaction_type === selectedTab || c.transaction_type === 'ALL'
      );
      // If categories are explicitly typed, use matching; otherwise fallback to full list
      if (tabMatch.length > 0) {
        list = tabMatch;
      }
    } else if (selectedTab === 'ALL' && allowedTransactionTypes) {
      // In ALL tab, filter out disallowed categories for current group
      list = list.filter(
        (c) =>
          !c.transaction_type ||
          c.transaction_type === 'ALL' ||
          allowedTransactionTypes.includes(c.transaction_type as TransactionType)
      );
    }

    // Filter by search query if typed
    const term = searchText.trim().toLowerCase();
    if (term) {
      list = list.filter((item) => {
        const nameMatch = item.name.toLowerCase().includes(term);
        const groupMatch = item.group_name?.toLowerCase().includes(term);
        const descMatch = item.description?.toLowerCase().includes(term);
        return nameMatch || groupMatch || descMatch;
      });
    }

    return list;
  }, [allCategories, selectedTab, searchText, allowedTransactionTypes]);

  const handleSelect = useCallback(
    (item: Category) => {
      onSelect(item);
      setSearchText('');
      onClose();
      Keyboard.dismiss();
    },
    [onSelect, onClose]
  );

  const handleClear = useCallback(() => {
    onSelect(null);
    setSearchText('');
    onClose();
    Keyboard.dismiss();
  }, [onSelect, onClose]);

  const handleAddNew = () => {
    if (onAddNewCategory) {
      onAddNewCategory();
    } else {
      toast.info('Custom category creation coming soon');
    }
  };

  return (
    <Modal
      visible={isVisible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}>
      <View
        className="bg-background flex-1"
        style={{
          paddingTop: Math.max(insets.top, 16),
        }}>
        {/* Top Handle Bar */}
        <View className="items-center pt-1 pb-1">
          <View className="bg-border h-1 w-12 rounded-full" />
        </View>

        {/* Modal Header */}
        <View className="border-border/40 flex-row items-center justify-between border-b px-5 py-2.5">
          <View className="flex-row items-center">
            <Text variant="default" size="h4" className="text-foreground font-bold">
              Select Category
            </Text>
            {selectedValue && (
              <TouchableOpacity onPress={handleClear} activeOpacity={0.7} className="ml-3">
                <Badge label="Clear" variant="error" />
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            onPress={onClose}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            className="bg-muted/60 h-8 w-8 items-center justify-center rounded-full active:opacity-60">
            <Ionicons
              name="close"
              size={18}
              color={isDark ? themeColors.dark.mutedForeground : themeColors.mutedForeground}
            />
          </TouchableOpacity>
        </View>

        {/* Category Type Filter Tabs */}
        <View className="pt-2 pb-2">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
            {visibleTabs.map((tab) => {
              const isTabActive = selectedTab === tab.value;
              const tabColor = tab.color || themeColors.primary;

              return (
                <TouchableOpacity
                  key={tab.value}
                  activeOpacity={0.7}
                  onPress={() => setSelectedTab(tab.value)}
                  style={{
                    backgroundColor: isTabActive
                      ? isDark
                        ? `${tabColor}30`
                        : `${tabColor}15`
                      : undefined,
                    borderColor: isTabActive ? tabColor : undefined,
                  }}
                  className={`rounded-full border px-3.5 py-1.5 ${
                    isTabActive ? '' : 'bg-muted border-border'
                  }`}>
                  <Text
                    style={{
                      color: isTabActive
                        ? tabColor
                        : isDark
                          ? themeColors.gray[400]
                          : themeColors.gray[600],
                      fontWeight: isTabActive ? '700' : '500',
                    }}
                    className="text-xs">
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Search Input */}
        <View className="px-4 py-1">
          <SearchBar
            placeholder="Search category..."
            value={searchText}
            onChangeText={setSearchText}
            onClear={() => setSearchText('')}
          />
        </View>

        {/* Categories 3-Column Grid */}
        <View className="flex-1 px-3 pt-2">
          {isLoading && allCategories.length === 0 ? (
            <View className="flex-1 items-center justify-center">
              <Spinner size="large" />
            </View>
          ) : (
            <FlatList
              data={filteredListData}
              keyExtractor={(item) => item.id}
              numColumns={3}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 24, paddingTop: 4 }}
              ListEmptyComponent={
                <View className="items-center py-20">
                  <Ionicons name="grid-outline" size={44} color={themeColors.gray[300]} />
                  <Text variant="muted" size="p2" className="mt-4 text-center">
                    {searchText ? 'No matching categories found' : 'No categories available'}
                  </Text>
                </View>
              }
              renderItem={({ item }) => {
                const isSelected = item.id === selectedValue;
                const catColor = item.color || themeColors.primary;

                return (
                  <View className="flex-1 p-1" style={{ maxWidth: '33.33%' }}>
                    <TouchableOpacity
                      activeOpacity={0.75}
                      onPress={() => handleSelect(item)}
                      style={{
                        backgroundColor: isSelected
                          ? isDark
                            ? `${catColor}30`
                            : `${catColor}15`
                          : undefined,
                        borderColor: isSelected ? catColor : undefined,
                        borderWidth: isSelected ? 1.5 : 1,
                      }}
                      className={`relative h-[88px] items-center justify-center rounded-sm border p-2 ${
                        isSelected ? '' : 'bg-muted/50 border-border'
                      }`}>
                      {/* Selected Checkmark Badge */}
                      {isSelected && (
                        <View
                          style={{ backgroundColor: catColor }}
                          className="absolute top-1.5 right-1.5 z-10 h-4 w-4 items-center justify-center rounded-full">
                          <Ionicons name="checkmark" size={10} color="#ffffff" />
                        </View>
                      )}

                      {/* Icon Container */}
                      <View
                        style={{
                          backgroundColor: isDark ? `${catColor}25` : `${catColor}15`,
                        }}
                        className="mb-1.5 h-10 w-10 items-center justify-center rounded-full">
                        <CategoryIcon
                          icon={item.icon}
                          iconType={item.icon_type}
                          color={catColor}
                          size={20}
                        />
                      </View>

                      {/* Category Name */}
                      <Text
                        variant="default"
                        size="l2"
                        style={{
                          color: isSelected
                            ? catColor
                            : isDark
                              ? themeColors.white
                              : themeColors.gray[900],
                          fontWeight: isSelected ? '700' : '600',
                        }}
                        numberOfLines={1}
                        className="text-center text-xs">
                        {item.name}
                      </Text>
                    </TouchableOpacity>
                  </View>
                );
              }}
            />
          )}
        </View>

        {/* Bottom Button: + Add New Category */}
        <ScreenFooter>
          <Button
            label="Add New Category"
            onPress={handleAddNew}
            variant="primary"
            disabled
            icon={<Ionicons name="add" size={20} color="#ffffff" />}
          />
        </ScreenFooter>
      </View>
    </Modal>
  );
};

export const CategorySelectModal = React.memo(CategorySelectModalComponent);
