import React, { useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { Ionicons } from '@expo/vector-icons';
import { AppBottomSheet } from '@/components/primitives/bottom-sheet/AppBottomSheet';
import { AppPressable } from '@/components/ui/atoms/AppPressable';
import { Button } from '@/components/ui/atoms/Button';
import { StatusPill } from '@/components/ui/atoms/StatusPill';
import { Text } from '@/components/ui/atoms/Text';
import { useTheme } from '@/core/hooks/useTheme';
import { cn } from '@/utils/cn';
import { formatCurrency } from '@/utils/currency';
import { ImportInitResponse } from '../../../../types';
import { SettingsSectionHeader } from '../../SettingsListRow';
import { SYSTEM_COLUMNS_LOWER } from '../constants';

interface MappingStepProps {
  importData: ImportInitResponse | null;
  mapping: Record<string, string>;
  onMappingChange: (col: string, val: string) => void;
  onProcess: () => void;
}

export const MappingStep = ({
  importData,
  mapping,
  onMappingChange,
  onProcess,
}: MappingStepProps) => {
  const { colors, isDark } = useTheme();
  const mutedHex = isDark ? colors.dark.mutedForeground : colors.mutedForeground;
  const [activeColumn, setActiveColumn] = useState<string | null>(null);
  const sheetRef = useRef<BottomSheetModal>(null);

  if (!importData) return null;

  const groupMemberNamesLower = new Set(
    (importData.group_columns || []).map((m) => m.name.trim().toLowerCase()).filter(Boolean)
  );
  const filteredColumns = (importData.file_columns || []).filter((col) => {
    const clean = col.trim().toLowerCase();
    if (groupMemberNamesLower.has(clean)) return true;
    return !SYSTEM_COLUMNS_LOWER.has(clean);
  });

  const detectedFormatLabel =
    importData.detected_format === 'bahipen_csv'
      ? 'BahiPen Native Backup'
      : importData.detected_format === 'splitwise'
        ? 'Splitwise CSV'
        : 'Custom CSV / Excel';

  const isAllMapped = filteredColumns.every((col) => !!mapping[col]);

  const handleOpenSelector = (col: string) => {
    setActiveColumn(col);
    sheetRef.current?.present();
  };

  return (
    <View className="flex-1">
      {/* Dry-Run Preview */}
      {(importData.total_rows || importData.detected_format) && (
        <View className="border-border/35 bg-card border-b px-4 py-3.5">
          <View className="mb-2 flex-row items-center justify-between">
            <Text size="c1" variant="muted" className="font-bold tracking-widest uppercase">
              Dry-Run Preview
            </Text>
            <StatusPill label={detectedFormatLabel} tone="primary" size="xs" />
          </View>
          <View className="flex-row flex-wrap items-center gap-2">
            {typeof importData.total_rows === 'number' && (
              <StatusPill label={`${importData.total_rows} rows`} tone="neutral" size="xs" />
            )}
            {importData.date_range && (
              <StatusPill label={importData.date_range} tone="neutral" size="xs" />
            )}
            {typeof importData.total_spend === 'number' && importData.total_spend > 0 && (
              <StatusPill
                label={`Total: ${formatCurrency(importData.total_spend)}`}
                tone="income"
                size="xs"
              />
            )}
            {typeof importData.estimated_duplicates === 'number' &&
              importData.estimated_duplicates > 0 && (
                <StatusPill
                  label={`${importData.estimated_duplicates} duplicates skipped`}
                  tone="warning"
                  size="xs"
                />
              )}
          </View>
        </View>
      )}

      {/* Help Banner */}
      <View className="px-4 py-3">
        <View className="bg-primary-soft flex-row items-center gap-x-2.5 rounded-lg px-3.5 py-3">
          <Ionicons name="information-circle-outline" size={18} color={colors.primary} />
          <Text size="l1" variant="primary" className="flex-1 font-medium">
            Map each file column to its matching group member.
          </Text>
        </View>
      </View>

      <SettingsSectionHeader title={`Column Assignments (${filteredColumns.length})`} />

      <View>
        {filteredColumns.map((col, index) => {
          const mappedMemberId = mapping[col];
          const mappedMember = (importData.group_columns || []).find(
            (m) => m.user_id === mappedMemberId
          );
          const showDivider = index < filteredColumns.length - 1;

          return (
            <View
              key={col}
              className={cn('bg-card px-4 py-3.5', showDivider && 'border-border/35 border-b')}>
              <View className="mb-2.5 flex-row items-center justify-between">
                <View className="min-w-0 flex-1 pr-2">
                  <Text size="l2" variant="muted" className="font-semibold uppercase">
                    File Column
                  </Text>
                  <Text
                    size="b1"
                    className="text-foreground mt-0.5 font-semibold"
                    numberOfLines={1}>
                    {col}
                  </Text>
                </View>
                {mappedMember && (
                  <StatusPill label="Mapped" tone="income" icon="checkmark" size="xs" />
                )}
              </View>

              <AppPressable
                onPress={() => handleOpenSelector(col)}
                haptic="selection"
                scaleFeedback={false}
                className={cn(
                  'h-12 flex-row items-center justify-between rounded-lg border px-3.5',
                  mappedMember
                    ? 'bg-muted/35 border-border/55'
                    : 'bg-muted/60 border-border border-dashed'
                )}>
                <View className="flex-row items-center gap-x-2.5">
                  <View
                    className={cn(
                      'h-7 w-7 items-center justify-center rounded-full',
                      mappedMember ? 'bg-primary-soft' : 'bg-card'
                    )}>
                    <Ionicons
                      name={mappedMember ? 'person' : 'person-outline'}
                      size={14}
                      color={mappedMember ? colors.primary : mutedHex}
                    />
                  </View>
                  <Text
                    size="b2"
                    className={cn(
                      'font-semibold',
                      mappedMember ? 'text-foreground' : 'text-muted-foreground'
                    )}>
                    {mappedMember ? mappedMember.name : 'Select Group Member'}
                  </Text>
                </View>
                <Ionicons name="chevron-down" size={16} color={mutedHex} />
              </AppPressable>
            </View>
          );
        })}
      </View>

      <View className="px-4 pt-5 pb-10">
        <Button
          label="Finalize & Import"
          onPress={onProcess}
          disabled={!isAllMapped}
          className="h-12 rounded-xl"
        />
      </View>

      {/* Member Selection Bottom Sheet */}
      <AppBottomSheet
        sheetRef={sheetRef}
        snapPoints={['55%']}
        title={activeColumn ? `Map Column: ${activeColumn}` : 'Select Member'}>
        {activeColumn && (
          <ScrollView showsVerticalScrollIndicator={false} className="mt-2">
            {(importData.group_columns || []).map((item) => {
              const isSelected = mapping[activeColumn] === item.user_id;
              const isAssignedToOther = Object.entries(mapping).some(
                ([col, val]) => val === item.user_id && col !== activeColumn
              );

              return (
                <AppPressable
                  key={item.user_id}
                  disabled={isAssignedToOther}
                  haptic="selection"
                  scaleFeedback={false}
                  onPress={() => {
                    onMappingChange(activeColumn, item.user_id);
                    sheetRef.current?.dismiss();
                  }}
                  className={cn(
                    'mb-2 flex-row items-center justify-between rounded-lg border px-3.5 py-3',
                    isSelected ? 'bg-primary-soft border-primary/40' : 'bg-card border-border/45'
                  )}>
                  <View className="flex-row items-center gap-x-3">
                    <View
                      className={cn(
                        'h-9 w-9 items-center justify-center rounded-full',
                        isSelected ? 'bg-card' : 'bg-muted'
                      )}>
                      <Ionicons
                        name="person-outline"
                        size={16}
                        color={isSelected ? colors.primary : mutedHex}
                      />
                    </View>
                    <View>
                      <Text
                        size="b2"
                        className={cn(
                          'font-semibold',
                          isSelected ? 'text-primary' : 'text-foreground'
                        )}>
                        {item.name}
                      </Text>
                      {isAssignedToOther && (
                        <Text size="l2" variant="muted" className="mt-0.5">
                          Already mapped
                        </Text>
                      )}
                    </View>
                  </View>
                  {isSelected && (
                    <Ionicons name="checkmark-circle" size={19} color={colors.primary} />
                  )}
                </AppPressable>
              );
            })}
          </ScrollView>
        )}
      </AppBottomSheet>
    </View>
  );
};
