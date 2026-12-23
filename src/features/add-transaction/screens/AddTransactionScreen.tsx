import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { addMonths } from 'date-fns';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { useTheme } from '@/core/hooks/useTheme';
import { EmptyState } from '@/components/feedback/EmptyState';
import { AppPressable } from '@/components/ui/atoms/AppPressable';
import { Button } from '@/components/ui/atoms/Button';
import { Text } from '@/components/ui/atoms/Text';
import { Header } from '@/components/ui/organisms/Header';
import { DatePickerModal } from '@/components/ui/organisms/DatePickerModal';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { KeyboardContainer } from '@/components/ui/templates/KeyboardContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { ScreenFooter } from '@/components/ui/templates/ScreenFooter';
import { GroupItem } from '@/features/groups/types';
import { CategorySelectModal } from '@/features/category/components/CategorySelectModal';

import { PAYMENT_METHODS } from '../constants';
import { useAddTransactionController } from '../hooks/useAddTransactionController';
import { SplitDetailsSheet } from '../split-details/index';
import { AmountHeroInput } from '../components/AmountHeroInput';
import { InlineContextSelector } from '../components/InlineContextSelector';
import { NotesCategoryRow } from '../components/NotesCategoryRow';
import { SelectionBottomSheet } from '../components/SelectionBottomSheet';
import { SplitSummaryBanner } from '../components/SplitSummaryBanner';
import { TransactionContextCard } from '../components/TransactionContextCard';
import { TransactionOptionsSection } from '../components/TransactionOptionsSection';
import { TransactionTypeSelector } from '../components/TransactionTypeSelector';

interface AddTransactionScreenProps {
  onBackPress?: () => void;
  isActive?: boolean;
  onSelectorStateChange?: (isOpen: boolean) => void;
}

export const AddTransactionScreen: React.FC<AddTransactionScreenProps> = ({
  onBackPress,
  isActive = true,
  onSelectorStateChange,
}) => {
  const { colors } = useTheme();
  const c = useAddTransactionController({
    onBackPress,
    isActive,
    onSelectorStateChange,
  });

  const isLoadingInitialState = Boolean(
    (c.transactionId && (c.isTransactionLoading || !c.isInitialized)) ||
    (c.groupId && !c.selectedContext)
  );

  return (
    <ScreenContainer includeSafeArea={false} horizontalPadding={0}>
      <Header
        variant="navigation"
        title={
          <View>
            <Text variant="default" size="s2" className="text-foreground font-bold">
              {c.transactionId ? 'Edit Transaction' : 'Add Transaction'}
            </Text>
            <Text variant="muted" size="l2" className="text-muted-foreground">
              {c.transactionId ? 'Update your transaction details' : 'Track your money easily'}
            </Text>
          </View>
        }
        onBackPress={c.handleBack}
        rightActions={
          c.selectedContext && !isLoadingInitialState ? (
            <AppPressable
              onPress={c.handleSave}
              disabled={c.isSaving || c.isUploading}
              className="px-2 py-1">
              <Text
                variant="primary"
                size="p1"
                className={`font-bold ${c.isSaving || c.isUploading ? 'opacity-55' : ''}`}>
                {c.isSaving ? 'Saving...' : c.isUploading ? 'Uploading...' : 'Save'}
              </Text>
            </AppPressable>
          ) : undefined
        }
      />

      {c.initialLoadError ? (
        <View className="bg-background flex-1 justify-center px-4">
          <EmptyState
            type="error"
            title="Unable to load details"
            description={c.initialLoadErrorMessage}
            actionLabel="Try Again"
            onAction={c.retryInitialLoad}
            loading={c.isRetryingInitialLoad}
          />
        </View>
      ) : isLoadingInitialState ? (
        <View className="bg-background flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : !c.selectedContext && c.isSelectorOpen ? (
        <InlineContextSelector onSelect={c.handleSelectContext} />
      ) : (
        <KeyboardContainer>
          {/* Fixed Context Pill */}
          <View className="border-border/30 bg-background z-10 border-b">
            <TransactionContextCard
              selectedContext={c.selectedContext}
              contextDisplay={c.contextDisplay}
              disabled={Boolean(c.groupId)}
              hasError={c.fieldErrors.context}
              memberCount={
                c.groupDetails?.total_members ||
                (c.selectedContext as GroupItem)?.total_members ||
                c.participants.length
              }
              onPress={() => {
                if (!c.groupId) c.setIsSelectorOpen(true);
              }}
              onClear={!c.groupId && c.selectedContext ? c.handleClearContext : undefined}
            />
          </View>

          <KeyboardAwareScrollView bottomOffset={80} showsVerticalScrollIndicator={false}>
            <View className="pt-2">
              <TransactionTypeSelector
                selectedType={c.transactionType}
                availableTypes={c.availableTypes}
                onSelectType={c.handleSelectTransactionType}
                isLoading={c.isTypesLoading}
              />
            </View>

            <AppContainer className="pt-1">
              <AmountHeroInput
                displayAmount={c.displayAmount}
                rawAmount={c.amount}
                amountMaxLength={c.amountMaxLength}
                hasError={c.fieldErrors.amount}
                autoFocus={!c.initialAmount}
                onChangeText={c.handleAmountChange}
                onBlurFormat={c.handleAmountBlur}
                onClear={() => c.setAmount('')}
              />

              <NotesCategoryRow
                description={c.description}
                transactionType={c.transactionType}
                hasDescriptionError={c.fieldErrors.description}
                autoFocusDescription={Boolean(c.initialAmount && !c.initialDescription)}
                onChangeDescription={c.handleDescriptionChange}
                onClearDescription={() => c.setDescription('')}
              />

              <SplitSummaryBanner
                transactionType={c.transactionType}
                payerName={c.payerName}
                splitLabel={c.splitLabel}
                splitCount={c.splitDetails.length}
                onPress={() => c.setIsSplitModalVisible(true)}
              />

              <TransactionOptionsSection
                selectedDate={c.selectedDate}
                paymentMethod={c.paymentMethod}
                category={c.category}
                attachments={c.attachments}
                notes={c.notes}
                onOpenDatePicker={() => c.setDatePickerVisible(true)}
                onOpenPaymentMethodSheet={() => c.methodSheetRef.current?.present()}
                onOpenCategoryModal={() => c.setCategoryModalVisible(true)}
                onAddAttachment={c.handleAddAttachment}
                onRemoveAttachment={c.handleRemoveAttachment}
                onChangeNotes={c.handleNotesChange}
              />
            </AppContainer>
          </KeyboardAwareScrollView>

          <ScreenFooter>
            <Button
              variant="primary"
              label={c.isUploading ? 'Uploading...' : c.transactionId ? 'Update' : 'Save'}
              onPress={c.handleSave}
              loading={c.isSaving || c.isUploading}
              disabled={c.isSaving || c.isUploading}
              className="w-full"
            />
          </ScreenFooter>
        </KeyboardContainer>
      )}

      {/* Bottom Sheets & Modals */}
      <SplitDetailsSheet
        isVisible={c.isSplitModalVisible}
        onClose={() => c.setIsSplitModalVisible(false)}
        amount={parseFloat(c.amount) || 0}
        transactionType={c.transactionType}
        selectedContext={c.selectedContext}
        currentUserId={c.currentUserId}
        paidBy={c.paidBy}
        setPaidBy={c.setPaidBy}
        paidMethod={c.paidMethod}
        setPaidMethod={c.setPaidMethod}
        splitDetails={c.splitDetails}
        setSplitDetails={c.setSplitDetails}
        splitMethod={c.splitMethod}
        setSplitMethod={c.setSplitMethod}
      />

      <SelectionBottomSheet
        sheetRef={c.typeSheetRef}
        title="Transaction Type"
        options={c.availableTypes}
        selectedValue={c.transactionType}
        onSelect={c.setTransactionType}
      />

      <SelectionBottomSheet
        sheetRef={c.methodSheetRef}
        title="Payment Method"
        options={PAYMENT_METHODS}
        selectedValue={c.paymentMethod}
        onSelect={c.setPaymentMethod}
      />

      <DatePickerModal
        visible={c.isDatePickerVisible}
        onClose={() => c.setDatePickerVisible(false)}
        mode="single"
        initialDate={new Date(c.selectedDate)}
        maxDate={addMonths(new Date(), 1)}
        onApplySingle={c.handleApplySingleDate}
      />

      <CategorySelectModal
        isVisible={c.isCategoryModalVisible}
        onClose={c.handleCloseCategoryModal}
        selectedValue={c.category?.id}
        categoriesList={c.categoriesList}
        onSelect={c.handleCategorySelect}
        transactionType={c.transactionType}
        groupType={c.groupType}
        allowedTransactionTypes={c.allowedTransactionTypes}
      />
    </ScreenContainer>
  );
};
