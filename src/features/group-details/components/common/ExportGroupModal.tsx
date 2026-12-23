import React, { memo, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppModal } from '@/components/primitives/modal/AppModal';
import { AppPressable } from '@/components/ui/atoms/AppPressable';
import { Text } from '@/components/ui/atoms/Text';
import { useTheme } from '@/core/hooks/useTheme';
import { GroupExportFormat, useReportExport } from '@/features/reports/hooks/useReportExport';

interface ExportGroupModalProps {
  visible: boolean;
  onClose: () => void;
  groupId: string;
  groupName?: string;
}

const ExportGroupModal: React.FC<ExportGroupModalProps> = ({
  visible,
  onClose,
  groupId,
  groupName,
}) => {
  const { colors, isDark } = useTheme();
  const mutedHex = isDark ? colors.dark.mutedForeground : colors.mutedForeground;
  const { exportGroupReport, isExporting } = useReportExport();
  const [activeFormat, setActiveFormat] = useState<GroupExportFormat | null>(null);

  const handleSelect = async (format: GroupExportFormat) => {
    setActiveFormat(format);
    try {
      const ok = await exportGroupReport({ groupId, groupName, format });
      if (ok) {
        onClose();
      }
    } finally {
      setActiveFormat(null);
    }
  };

  return (
    <AppModal
      visible={visible}
      onClose={onClose}
      position="bottom"
      dismissible={!isExporting}
      title="Export Report">
      <View className="w-full pt-1 pb-2">
        <Text size="l1" variant="muted" className="mb-3 leading-snug">
          Choose a format to download this group&apos;s transactions.
        </Text>

        <View className="border-border/60 bg-muted/45 overflow-hidden rounded-xl border">
          <AppPressable
            onPress={() => void handleSelect('csv')}
            disabled={isExporting}
            haptic="selection"
            scaleFeedback={false}
            accessibilityRole="button"
            accessibilityLabel="Export CSV File"
            className="border-border/55 w-full flex-row items-center border-b px-3.5 py-3.5">
            <View className="bg-primary-soft mr-3.5 h-10 w-10 shrink-0 items-center justify-center rounded-full">
              <Ionicons name="document-text-outline" size={19} color={colors.primary} />
            </View>
            <View className="min-w-0 flex-1 pr-2">
              <Text size="b1" className="text-foreground font-semibold">
                CSV File (.csv)
              </Text>
              <Text size="l1" variant="muted" className="mt-0.5">
                Easy to re-import in Excel
              </Text>
            </View>
            <View className="shrink-0 items-center justify-center">
              {isExporting && activeFormat === 'csv' ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Ionicons name="download-outline" size={19} color={colors.primary} />
              )}
            </View>
          </AppPressable>

          <AppPressable
            onPress={() => void handleSelect('excel')}
            disabled={isExporting}
            haptic="selection"
            scaleFeedback={false}
            accessibilityRole="button"
            accessibilityLabel="Export Excel File"
            className="w-full flex-row items-center px-3.5 py-3.5">
            <View className="bg-income-soft mr-3.5 h-10 w-10 shrink-0 items-center justify-center rounded-full">
              <Ionicons name="grid-outline" size={19} color={colors.finance.income} />
            </View>
            <View className="min-w-0 flex-1 pr-2">
              <Text size="b1" className="text-foreground font-semibold">
                Excel File (.xlsx)
              </Text>
              <Text size="l1" variant="muted" className="mt-0.5">
                For Excel &amp; Google Sheets
              </Text>
            </View>
            <View className="shrink-0 items-center justify-center">
              {isExporting && activeFormat === 'excel' ? (
                <ActivityIndicator size="small" color={colors.finance.income} />
              ) : (
                <Ionicons name="download-outline" size={19} color={mutedHex} />
              )}
            </View>
          </AppPressable>
        </View>
      </View>
    </AppModal>
  );
};

export default memo(ExportGroupModal);
