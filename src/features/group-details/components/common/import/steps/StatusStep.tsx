import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/atoms/Button';
import { Text } from '@/components/ui/atoms/Text';
import { useTheme } from '@/core/hooks/useTheme';

interface StatusStepProps {
  type: 'UPLOADING' | 'PROCESSING' | 'SUCCESS' | 'ERROR';
  error?: string | null;
  onRetry?: () => void;
  onCancel?: () => void;
  onFinish?: () => void;
}

export const StatusStep = ({ type, error, onRetry, onCancel, onFinish }: StatusStepProps) => {
  const { colors } = useTheme();

  if (type === 'UPLOADING' || type === 'PROCESSING') {
    return (
      <View className="w-full flex-1 items-center justify-center px-6 py-16">
        <View className="bg-primary-soft mb-5 h-16 w-16 items-center justify-center rounded-full">
          <ActivityIndicator size="small" color={colors.primary} />
        </View>
        <Text size="s1" className="text-foreground text-center font-bold">
          {type === 'UPLOADING' ? 'Analyzing File' : 'Syncing Data'}
        </Text>
        <Text size="l1" variant="muted" className="mt-1.5 px-4 text-center leading-relaxed">
          {type === 'UPLOADING'
            ? 'Checking columns and preparing mapping data...'
            : 'Importing transaction records into your group activity.'}
        </Text>
      </View>
    );
  }

  if (type === 'SUCCESS') {
    return (
      <View className="w-full flex-1 items-center justify-center px-6 py-12">
        <View className="bg-income-soft mb-5 h-16 w-16 items-center justify-center rounded-full">
          <Ionicons name="checkmark-circle" size={32} color={colors.finance.income} />
        </View>
        <Text size="h4" className="text-foreground text-center font-bold">
          All Done!
        </Text>
        <Text size="l1" variant="muted" className="mt-1.5 mb-8 px-2 text-center leading-relaxed">
          Your import has started successfully. Transactions will show up in group activity shortly.
        </Text>
        <View className="w-full">
          <Button label="View Group" onPress={onFinish!} className="h-12 rounded-xl" />
        </View>
      </View>
    );
  }

  return (
    <View className="w-full flex-1 items-center justify-center px-6 py-12">
      <View className="bg-expense-soft mb-5 h-16 w-16 items-center justify-center rounded-full">
        <Ionicons name="alert-circle" size={32} color={colors.finance.expense} />
      </View>
      <Text size="h4" className="text-foreground text-center font-bold">
        Import Failed
      </Text>
      <Text size="l1" variant="muted" className="mt-1.5 mb-8 px-2 text-center leading-relaxed">
        {error || 'Something went wrong while processing your file.'}
      </Text>
      <View className="w-full gap-y-3">
        <Button label="Try Another File" onPress={onRetry!} className="h-12 rounded-xl" />
        <Button
          label="Close"
          variant="outline"
          onPress={onCancel}
          className="border-border/60 h-12 rounded-xl"
        />
      </View>
    </View>
  );
};
