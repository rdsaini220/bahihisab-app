import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { toast } from '@/components/primitives/toast';
import { AppPressable } from '@/components/ui/atoms/AppPressable';
import { Button } from '@/components/ui/atoms/Button';
import { Text } from '@/components/ui/atoms/Text';
import { useTheme } from '@/core/hooks/useTheme';
import { saveAndShareFile } from '@/core/utils/fileExport';
import { cn } from '@/utils/cn';
import { SettingsSectionHeader } from '../../SettingsListRow';
import { IMPORT_SOURCES, buildImportSampleCsv } from '../constants';

interface SourceStepProps {
  dataType: string;
  onDataTypeChange: (val: string) => void;
  file: DocumentPicker.DocumentPickerAsset | null;
  onPickDocument: () => void;
  onClearFile: () => void;
  onContinue: () => void;
  memberNames?: string[];
  currency?: string;
}

const formatFileSize = (bytes?: number): string => {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(1)} MB`;
};

export const SourceStep = ({
  dataType,
  onDataTypeChange,
  file,
  onPickDocument,
  onClearFile,
  onContinue,
  memberNames,
  currency,
}: SourceStepProps) => {
  const { colors, isDark } = useTheme();
  const [isSourceExpanded, setIsSourceExpanded] = useState(true);

  const selectedSource = useMemo(
    () => IMPORT_SOURCES.find((s) => s.id === dataType) || IMPORT_SOURCES[0],
    [dataType]
  );

  const mutedHex = isDark ? colors.dark.mutedForeground : colors.mutedForeground;
  const foregroundHex = isDark ? colors.dark.foreground : colors.foreground;

  const handleDownloadSample = async () => {
    try {
      const content = buildImportSampleCsv({
        sourceId: dataType,
        memberNames,
        currency,
      });
      await saveAndShareFile({
        content,
        fileName: `${selectedSource.sampleFilePrefix}.csv`,
        mimeType: 'text/csv',
        dialogTitle: `${selectedSource.label} Sample CSV`,
      });
    } catch {
      toast.error('Unable to create sample CSV');
    }
  };

  return (
    <View className="flex-1 pb-6">
      {/* 1. Choose Source */}
      <View>
        <View className="bg-muted/75 border-border/35 flex-row items-center justify-between border-y px-4 py-2">
          <Text size="c1" variant="muted" className="font-bold tracking-widest uppercase">
            1. Choose Format
          </Text>
          <AppPressable
            onPress={() => setIsSourceExpanded((prev) => !prev)}
            scaleFeedback={false}
            hitSlop={6}
            className="flex-row items-center gap-1">
            <Text size="l2" variant="muted" className="font-semibold">
              {isSourceExpanded ? 'Collapse' : 'Change'}
            </Text>
            <Ionicons
              name={isSourceExpanded ? 'chevron-up' : 'chevron-down'}
              size={13}
              color={mutedHex}
            />
          </AppPressable>
        </View>

        {isSourceExpanded ? (
          <View>
            {IMPORT_SOURCES.map((source, index) => {
              const isSelected = dataType === source.id;
              const showDivider = index < IMPORT_SOURCES.length - 1;
              return (
                <AppPressable
                  key={source.id}
                  onPress={() => onDataTypeChange(source.id)}
                  haptic="selection"
                  scaleFeedback={false}
                  className={cn(
                    'flex-row items-center justify-between px-4 py-3.5',
                    isSelected ? 'bg-primary-soft' : 'bg-card',
                    showDivider && 'border-border/35 border-b'
                  )}>
                  <View className="min-w-0 flex-1 flex-row items-center pr-3">
                    <View
                      className={cn(
                        'mr-3.5 h-10 w-10 items-center justify-center rounded-full',
                        isSelected ? 'bg-card' : 'bg-muted'
                      )}>
                      <Ionicons
                        name={source.icon}
                        size={19}
                        color={isSelected ? colors.primary : mutedHex}
                      />
                    </View>
                    <View className="min-w-0 flex-1">
                      <Text size="b1" className="text-foreground font-semibold">
                        {source.label}
                      </Text>
                      <Text size="l1" variant="muted" className="mt-0.5" numberOfLines={1}>
                        {source.description}
                      </Text>
                    </View>
                  </View>

                  {isSelected ? (
                    <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                  ) : (
                    <Ionicons name="chevron-forward" size={16} color={mutedHex} />
                  )}
                </AppPressable>
              );
            })}
          </View>
        ) : (
          <AppPressable
            onPress={() => setIsSourceExpanded(true)}
            haptic="selection"
            scaleFeedback={false}
            className="bg-primary-soft flex-row items-center justify-between px-4 py-3.5">
            <View className="min-w-0 flex-1 flex-row items-center pr-3">
              <View className="bg-card mr-3.5 h-10 w-10 items-center justify-center rounded-full">
                <Ionicons name={selectedSource.icon} size={19} color={colors.primary} />
              </View>
              <View className="min-w-0 flex-1">
                <Text size="b1" className="text-foreground font-semibold">
                  {selectedSource.label}
                </Text>
                <Text size="l1" variant="muted" className="mt-0.5" numberOfLines={1}>
                  {selectedSource.description}
                </Text>
              </View>
            </View>
            <View className="flex-row items-center gap-1.5">
              <Ionicons name="checkmark-circle" size={19} color={colors.primary} />
              <Ionicons name="chevron-down" size={15} color={mutedHex} />
            </View>
          </AppPressable>
        )}
      </View>

      {/* 2. Upload File */}
      <View className="mt-2">
        {dataType === 'other' ? (
          <View className="bg-muted/75 border-border/35 flex-row items-center justify-between border-y px-4 py-2">
            <Text size="c1" variant="muted" className="font-bold tracking-widest uppercase">
              2. Upload File
            </Text>
            <AppPressable
              onPress={() => void handleDownloadSample()}
              haptic="selection"
              scaleFeedback={false}
              hitSlop={6}
              className="flex-row items-center gap-x-1">
              <Ionicons name="download-outline" size={13} color={colors.primary} />
              <Text size="l2" variant="primary" className="font-semibold">
                Sample CSV
              </Text>
            </AppPressable>
          </View>
        ) : (
          <SettingsSectionHeader title="2. Upload File" />
        )}

        <View className="px-4 pt-4">
          {!file ? (
            <View className="bg-muted/35 border-border/60 items-center justify-center rounded-lg border border-dashed px-5 py-7">
              <View className="bg-primary-soft mb-3 h-12 w-12 items-center justify-center rounded-full">
                <Ionicons name="cloud-upload-outline" size={24} color={colors.primary} />
              </View>

              <Text size="b1" className="text-foreground text-center font-semibold">
                Select {selectedSource.label} File
              </Text>
              <Text size="l1" variant="muted" className="mt-1 mb-4 px-2 text-center leading-snug">
                Supports .csv, .xlsx, .xls ({selectedSource.expectedColumnsHint})
              </Text>

              <AppPressable
                onPress={onPickDocument}
                haptic="selection"
                scaleFeedback={false}
                className="bg-card border-border/60 h-11 flex-row items-center justify-center rounded-lg border px-5">
                <Ionicons
                  name="document-text-outline"
                  size={16}
                  color={foregroundHex}
                  style={{ marginRight: 8 }}
                />
                <Text size="b2" className="text-foreground font-semibold">
                  Choose File
                </Text>
              </AppPressable>
            </View>
          ) : (
            <View className="bg-card border-border/45 rounded-lg border p-3.5">
              <View className="flex-row items-center justify-between">
                <View className="min-w-0 flex-1 flex-row items-center pr-3">
                  <View className="bg-income-soft mr-3 h-10 w-10 items-center justify-center rounded-full">
                    <Ionicons name="document-text" size={19} color={colors.finance.income} />
                  </View>
                  <View className="min-w-0 flex-1">
                    <Text size="b1" className="text-foreground font-semibold" numberOfLines={1}>
                      {file.name}
                    </Text>
                    <Text size="l1" variant="muted" className="mt-0.5">
                      {[formatFileSize(file.size), 'Ready to import'].filter(Boolean).join(' • ')}
                    </Text>
                  </View>
                </View>

                <View className="shrink-0 flex-row items-center gap-x-2">
                  <AppPressable
                    onPress={onPickDocument}
                    haptic="selection"
                    scaleFeedback={false}
                    className="bg-muted border-border/50 rounded-lg border px-3 py-2">
                    <Text size="l2" className="text-foreground font-semibold">
                      Change
                    </Text>
                  </AppPressable>
                  <AppPressable
                    onPress={onClearFile}
                    haptic="light"
                    scaleFeedback={false}
                    accessibilityLabel="Remove selected file"
                    className="bg-expense-soft h-9 w-9 items-center justify-center rounded-lg">
                    <Ionicons name="trash-outline" size={16} color={colors.finance.expense} />
                  </AppPressable>
                </View>
              </View>
            </View>
          )}

          {file && (
            <Button
              label="Continue to Import"
              onPress={onContinue}
              className="mt-5 h-12 rounded-xl"
            />
          )}
        </View>
      </View>
    </View>
  );
};
