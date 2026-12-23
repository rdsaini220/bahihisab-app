import React from 'react';
import { View } from 'react-native';
import { Text } from '@/components/ui/atoms/Text';
import { cn } from '@/utils/cn';
import { ImportStep } from '../../../../types';

interface StepIndicatorProps {
  currentStep: ImportStep;
}

const STEPS = [
  { id: 'SELECT_SOURCE', label: 'Source' },
  { id: 'MAPPING', label: 'Mapping' },
  { id: 'PROCESSING', label: 'Finalizing' },
];

const STEP_ORDER = ['SELECT_SOURCE', 'UPLOADING', 'MAPPING', 'PROCESSING', 'SUCCESS', 'ERROR'];

export const StepIndicator = ({ currentStep }: StepIndicatorProps) => {
  if (currentStep === 'SUCCESS' || currentStep === 'ERROR') return null;

  const currentIndex = STEP_ORDER.indexOf(currentStep);

  return (
    <View className="bg-card border-border/35 flex-row justify-between border-b px-4 py-3">
      {STEPS.map((step) => {
        const stepIndex = STEP_ORDER.indexOf(step.id);
        const isPending =
          currentIndex < stepIndex && !(step.id === 'MAPPING' && currentStep === 'UPLOADING');

        return (
          <View key={step.id} className="w-[31%] items-center">
            <View
              className={cn(
                'mb-1.5 h-1.5 w-full rounded-full',
                isPending ? 'bg-muted' : 'bg-primary'
              )}
            />
            <Text
              size="c1"
              className={cn(
                'font-bold tracking-wider uppercase',
                isPending ? 'text-muted-foreground' : 'text-primary'
              )}>
              {step.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
};
