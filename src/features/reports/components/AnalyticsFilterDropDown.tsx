import React, { memo, useState } from 'react';
import { TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/components/ui/atoms/Text';
import { DateRangeOption } from '../types';
import { DatePickerModal } from '@/components/ui/organisms/DatePickerModal';

interface AnalyticsFilterDropDownProps {
  rangeOption: DateRangeOption;
  customRange?: { start: Date; end: Date };
  onRangeChange: (option: DateRangeOption, customRange?: { start: Date; end: Date }) => void;
  iconOnly?: boolean;
}

const RANGE_LABELS: Record<string, string> = {
  [DateRangeOption.ALL_TIME]: 'All time',
  [DateRangeOption.MONTH]: 'This month',
  [DateRangeOption.THREE_MONTHS]: 'Last 3 months',
  [DateRangeOption.SIX_MONTHS]: 'Last 6 months',
  [DateRangeOption.ONE_YEAR]: 'Last 12 months',
  [DateRangeOption.FINANCIAL_YEAR]: 'Financial year',
  [DateRangeOption.CUSTOM]: 'Custom range',
};

const REVERSE_LABELS = Object.fromEntries(Object.entries(RANGE_LABELS).map(([k, v]) => [v, k]));

const AnalyticsFilterDropDown = ({
  rangeOption,
  customRange,
  onRangeChange,
  iconOnly = false,
}: AnalyticsFilterDropDownProps) => {
  const [showModal, setShowModal] = useState(false);

  const defaultTrigger = (
    <TouchableOpacity
      onPress={() => setShowModal(true)}
      activeOpacity={0.8}
      className="bg-card border-border h-10 flex-row items-center justify-between rounded-full border px-4">
      <Text size="p2" className="text-foreground mr-2 font-bold">
        {RANGE_LABELS[rangeOption] || 'Select Range'}
      </Text>
      <Ionicons name="chevron-down" size={14} className="text-muted-foreground" />
    </TouchableOpacity>
  );

  const iconTrigger = (
    <TouchableOpacity
      onPress={() => setShowModal(true)}
      activeOpacity={0.8}
      className="bg-muted h-10 w-10 items-center justify-center rounded-full">
      <Ionicons name="options-outline" size={20} className="text-foreground" />
    </TouchableOpacity>
  );

  const handleApplyRange = (
    range: { start: Date | null; end: Date | null },
    presetName?: string
  ) => {
    if (presetName && presetName !== 'Custom range' && REVERSE_LABELS[presetName]) {
      onRangeChange(REVERSE_LABELS[presetName] as DateRangeOption);
    } else if (range.start && range.end) {
      // Pass back CUSTOM with the specific dates
      onRangeChange(DateRangeOption.CUSTOM, { start: range.start, end: range.end });
    }
  };

  return (
    <>
      {iconOnly ? iconTrigger : defaultTrigger}

      <DatePickerModal
        visible={showModal}
        onClose={() => setShowModal(false)}
        mode="range"
        initialPreset={RANGE_LABELS[rangeOption]}
        initialRange={customRange}
        maxDate={new Date()}
        onApplyRange={handleApplyRange}
      />
    </>
  );
};

export default memo(AnalyticsFilterDropDown);
