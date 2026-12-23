import React, { memo } from 'react';
import { TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { useTheme } from '@/core/hooks/useTheme';
import { financeColors } from '@/core/theme/colors';
import { VALIDATION_LIMITS } from '@/core/constants/validation.constants';
import { AppPressable } from '@/components/ui/atoms/AppPressable';
import { Text } from '@/components/ui/atoms/Text';
import { CategoryIcon } from '@/features/category/components/CategoryIcon';
import { Category } from '@/features/category/types';
import { cn } from '@/utils/cn';
import { PAYMENT_METHODS } from '../constants';
import { Attachment, AttachmentPicker } from './AttachmentPicker';

interface TransactionOptionsSectionProps {
  selectedDate: string;
  paymentMethod: string;
  category: Category | null;
  attachments: Attachment[];
  notes: string;
  onOpenDatePicker: () => void;
  onOpenPaymentMethodSheet: () => void;
  onOpenCategoryModal: () => void;
  onAddAttachment: (attachment: Attachment) => void;
  onRemoveAttachment: (index: number) => void;
  onChangeNotes: (text: string) => void;
}

const TransactionOptionsSectionComponent: React.FC<TransactionOptionsSectionProps> = ({
  selectedDate,
  paymentMethod,
  category,
  attachments,
  notes,
  onOpenDatePicker,
  onOpenPaymentMethodSheet,
  onOpenCategoryModal,
  onAddAttachment,
  onRemoveAttachment,
  onChangeNotes,
}) => {
  const { colors, isDark } = useTheme();

  const parsedDate = new Date(selectedDate);
  const isToday = format(parsedDate, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');
  const timeStr = format(parsedDate, 'hh:mm a');
  const dateText = isToday ? 'Today' : format(parsedDate, 'dd MMM');

  const method = PAYMENT_METHODS.find((m) => m.value === paymentMethod);
  const methodIcon = method?.icon || 'wallet-outline';
  const methodLabel =
    method?.label || paymentMethod.charAt(0).toUpperCase() + paymentMethod.slice(1).toLowerCase();

  return (
    <>
      {/* 2-Column Grid: Date & Time + Payment Method */}
      <View className="mb-4 flex-row gap-3">
        <View className="flex-1">
          <Text
            variant="default"
            size="l2"
            className="text-muted-foreground mb-1.5 px-0.5 text-xs font-semibold">
            Date & Time
          </Text>
          <AppPressable
            onPress={onOpenDatePicker}
            scaleFeedback={false}
            className="bg-card border-border/80 min-h-13 flex-row items-center justify-between rounded-sm border px-2 py-1">
            <View className="bg-loan-soft border-loan/25 mr-2 h-8 w-8 items-center justify-center rounded-full border">
              <Ionicons name="calendar" size={15} color={financeColors.loan} />
            </View>
            <View className="mx-0.5 flex-1 justify-center">
              <Text
                variant="default"
                size="l2"
                className="text-foreground text-xs font-bold"
                numberOfLines={1}>
                {dateText}
              </Text>
              <Text
                variant="default"
                className="text-muted-foreground text-[8px]"
                numberOfLines={1}>
                {timeStr}
              </Text>
            </View>
            <Ionicons
              name="chevron-down"
              size={14}
              color={isDark ? colors.gray[400] : colors.gray[600]}
            />
          </AppPressable>
        </View>

        <View className="flex-1">
          <Text
            variant="default"
            size="l2"
            className="text-muted-foreground mb-1.5 px-0.5 font-semibold">
            Payment Method
          </Text>
          <AppPressable
            onPress={onOpenPaymentMethodSheet}
            scaleFeedback={false}
            className="bg-card border-border/80 min-h-13 flex-row items-center justify-between rounded-sm border px-2 py-1">
            <View className="bg-primary-soft border-primary/25 mr-2 h-8 w-8 items-center justify-center rounded-full border">
              <Ionicons
                name={methodIcon as React.ComponentProps<typeof Ionicons>['name']}
                size={16}
                color={colors.primary}
              />
            </View>
            <Text
              variant="default"
              size="l2"
              className="text-foreground mx-0.5 flex-1 text-xs font-bold"
              numberOfLines={1}>
              {methodLabel}
            </Text>
            <Ionicons
              name="chevron-down"
              size={14}
              color={isDark ? colors.gray[400] : colors.gray[600]}
            />
          </AppPressable>
        </View>
      </View>

      {/* Category Selector Card */}
      <View className="mb-4">
        <AppPressable
          onPress={onOpenCategoryModal}
          scaleFeedback={false}
          className="bg-card border-border/80 flex-row items-center justify-between rounded-sm border px-3 py-2.5">
          <View className="flex-1 flex-row items-center pr-2">
            {category ? (
              <View
                style={{
                  backgroundColor: isDark
                    ? `${category.color || colors.primary}30`
                    : `${category.color || colors.primary}18`,
                }}
                className="mr-3 h-10 w-10 items-center justify-center rounded-full">
                <CategoryIcon
                  icon={category.icon}
                  iconType={category.icon_type}
                  color={category.color || colors.primary}
                  size={20}
                />
              </View>
            ) : (
              <View className="bg-expense-soft border-expense/25 mr-3 h-10 w-10 items-center justify-center rounded-full border">
                <Ionicons name="pricetags" size={18} color={financeColors.expense} />
              </View>
            )}
            <View className="flex-1">
              <Text
                variant="default"
                size="p1"
                className={cn(
                  'text-sm font-bold',
                  category ? 'text-foreground' : 'text-muted-foreground'
                )}
                numberOfLines={1}>
                {category ? category.name : 'Select Category'}
              </Text>
              <Text variant="muted" size="l2" className="text-muted-foreground mt-0.5 text-[11px]">
                {category ? 'Tap to change category' : 'Food, Travel, Shopping, etc.'}
              </Text>
            </View>
          </View>
          <View className="flex-row items-center gap-x-1">
            {category && (
              <View className="bg-primary-soft border-primary/20 mr-1 rounded-full border px-2 py-0.5">
                <Text className="text-primary text-[10px] font-bold">Selected</Text>
              </View>
            )}
            <Ionicons
              name="chevron-forward"
              size={18}
              color={isDark ? colors.gray[400] : colors.gray[600]}
            />
          </View>
        </AppPressable>
      </View>

      {/* Image / Receipt Picker */}
      <AttachmentPicker
        attachments={attachments}
        onAddAttachment={onAddAttachment}
        onRemoveAttachment={onRemoveAttachment}
      />

      {/* Additional Notes */}
      <View className="mb-6">
        <View className="mb-1.5 flex-row items-center justify-between px-0.5">
          <Text variant="default" size="p2" className="text-muted-foreground font-semibold">
            Additional Notes
          </Text>
          {notes.length > 0 && (
            <Text
              variant="muted"
              size="l2"
              className={cn(
                'text-xs',
                notes.length >= VALIDATION_LIMITS.MAX_TRANSACTION_NOTES_LENGTH
                  ? 'text-error font-bold'
                  : notes.length >= VALIDATION_LIMITS.MAX_TRANSACTION_NOTES_LENGTH * 0.9
                    ? 'text-loan font-semibold'
                    : 'text-muted-foreground'
              )}>
              {notes.length}/{VALIDATION_LIMITS.MAX_TRANSACTION_NOTES_LENGTH}
            </Text>
          )}
        </View>
        <View className="bg-card border-border/80 flex-row items-start rounded-sm border p-3">
          <View className="bg-investment-soft border-investment/25 mt-0.5 mr-2.5 h-8 w-8 items-center justify-center rounded-full border">
            <Ionicons name="create-outline" size={15} color={financeColors.investment} />
          </View>
          <TextInput
            placeholder="Add any extra details here..."
            placeholderTextColor={colors.gray[400]}
            value={notes}
            maxLength={VALIDATION_LIMITS.MAX_TRANSACTION_NOTES_LENGTH}
            onChangeText={onChangeNotes}
            multiline
            className="text-foreground min-h-[50px] flex-1 p-0 font-sans text-sm font-medium"
            textAlignVertical="top"
          />
        </View>
      </View>
    </>
  );
};

export const TransactionOptionsSection = memo(TransactionOptionsSectionComponent);
