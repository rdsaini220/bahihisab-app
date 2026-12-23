import React, { memo } from 'react';
import { TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/core/hooks/useTheme';
import { financeColors } from '@/core/theme/colors';
import { VALIDATION_LIMITS } from '@/core/constants/validation.constants';
import { AppPressable } from '@/components/ui/atoms/AppPressable';
import { Text } from '@/components/ui/atoms/Text';
import { cn } from '@/utils/cn';
import { TRANSACTION_DESCRIPTION_PLACEHOLDERS, TransactionType } from '../constants';

interface NotesCategoryRowProps {
  description: string;
  transactionType: string;
  hasDescriptionError?: boolean;
  autoFocusDescription?: boolean;
  onChangeDescription: (text: string) => void;
  onClearDescription: () => void;
}

const NotesCategoryRowComponent: React.FC<NotesCategoryRowProps> = ({
  description,
  transactionType,
  hasDescriptionError = false,
  autoFocusDescription = false,
  onChangeDescription,
  onClearDescription,
}) => {
  const { colors } = useTheme();

  return (
    <View className="mb-4">
      <View className="mb-1.5 flex-row items-center justify-between px-0.5">
        <Text
          variant="default"
          size="p2"
          className={cn(
            'font-semibold',
            hasDescriptionError ? 'text-error' : 'text-muted-foreground'
          )}>
          Description
        </Text>
        {hasDescriptionError ? (
          <Text size="l2" className="text-error text-xs font-bold">
            Required
          </Text>
        ) : description.length > 0 ? (
          <Text
            variant="muted"
            size="l2"
            className={cn(
              'text-xs',
              description.length >= VALIDATION_LIMITS.MAX_TRANSACTION_TITLE_LENGTH
                ? 'text-error font-bold'
                : 'text-muted-foreground'
            )}>
            {description.length}/{VALIDATION_LIMITS.MAX_TRANSACTION_TITLE_LENGTH}
          </Text>
        ) : null}
      </View>

      <View
        className={cn(
          'bg-card flex-row items-center justify-between rounded-sm border px-3 py-3',
          hasDescriptionError ? 'border-error' : 'border-border/80'
        )}>
        <View className="bg-investment-soft border-investment/25 mr-3 h-10 w-10 items-center justify-center rounded-full border">
          <Ionicons name="document-text" size={18} color={financeColors.investment} />
        </View>
        <TextInput
          placeholder={
            TRANSACTION_DESCRIPTION_PLACEHOLDERS[transactionType as TransactionType] ||
            'e.g. Dinner, Grocery, Taxi...'
          }
          placeholderTextColor={colors.gray[400]}
          value={description}
          maxLength={VALIDATION_LIMITS.MAX_TRANSACTION_TITLE_LENGTH}
          autoFocus={autoFocusDescription}
          onChangeText={onChangeDescription}
          selectionColor={colors.primary}
          cursorColor={colors.primary}
          numberOfLines={1}
          multiline={false}
          style={{ paddingVertical: 0, textAlignVertical: 'center' }}
          className="text-foreground ml-1 flex-1 p-0 font-sans text-base font-medium"
        />
        {description.length > 0 && (
          <AppPressable
            onPress={onClearDescription}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            className="bg-muted h-7 w-7 items-center justify-center rounded-full">
            <Ionicons name="close" size={14} color={colors.gray[500]} />
          </AppPressable>
        )}
      </View>
    </View>
  );
};

export const NotesCategoryRow = memo(NotesCategoryRowComponent);
