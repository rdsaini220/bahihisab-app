import React, { useMemo } from 'react';
import { View, ActivityIndicator, RefreshControl } from 'react-native';
import { BottomSheetModal, BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { AppBottomSheet } from '@/components/primitives/bottom-sheet/AppBottomSheet';
import { Text } from '@/components/ui/atoms/Text';
import { Ionicons } from '@expo/vector-icons';
import { useTransactionHistory, TransactionHistoryRecord } from '../../hooks/useTransactionHistory';
import { format } from 'date-fns';
import { formatNumber } from '@/utils/formatNumber';
import { useAuthStore } from '@/core/store/auth.store';
import { useTheme } from '@/core/hooks/useTheme';

interface TransactionHistorySheetProps {
  sheetRef: React.RefObject<BottomSheetModal | null>;
  transactionId: string;
}

interface ChangedFieldDiff {
  label: string;
  oldValueText: string | null;
  newValueText: string;
}

interface ProcessedRecord extends TransactionHistoryRecord {
  diffs: ChangedFieldDiff[];
}

export const TransactionHistorySheet: React.FC<TransactionHistorySheetProps> = ({
  sheetRef,
  transactionId,
}) => {
  const { data, isLoading, isRefetching, error, refetch } = useTransactionHistory(transactionId);
  const { colors, isDark } = useTheme();
  const myId = useAuthStore((state) => state.user?.id);

  const rawHistoryRecords = useMemo(() => data || [], [data]);

  const processedHistoryRecords = useMemo<ProcessedRecord[]>(() => {
    if (!rawHistoryRecords.length) return [];

    // Sort records chronologically (oldest to newest) to track running state
    const chronological = [...rawHistoryRecords].reverse();

    const runningState: Record<string, any> = {};
    const processed: ProcessedRecord[] = [];

    for (const record of chronological) {
      const c = record.changes || {};
      const diffs: ChangedFieldDiff[] = [];

      if (record.action === 'CREATE') {
        Object.assign(runningState, c);
      } else if (record.action === 'UPDATE') {
        // Only include fields where value ACTUALLY changed compared to previous state

        if (c.amount !== undefined) {
          const oldVal = runningState.amount;
          if (oldVal === undefined || Number(oldVal) !== Number(c.amount)) {
            diffs.push({
              label: 'Amount',
              oldValueText: oldVal !== undefined ? `₹${formatNumber(oldVal)}` : null,
              newValueText: `₹${formatNumber(c.amount)}`,
            });
          }
          runningState.amount = c.amount;
        }

        if (c.title !== undefined) {
          const oldVal = runningState.title;
          if (oldVal === undefined || oldVal !== c.title) {
            diffs.push({
              label: 'Title',
              oldValueText: oldVal ? `"${oldVal}"` : null,
              newValueText: `"${c.title}"`,
            });
          }
          runningState.title = c.title;
        }

        if (c.category !== undefined) {
          const oldVal = runningState.category;
          if (oldVal === undefined || oldVal !== c.category) {
            diffs.push({
              label: 'Category',
              oldValueText: oldVal ? String(oldVal) : null,
              newValueText: String(c.category),
            });
          }
          runningState.category = c.category;
        }

        if (c.payment_method !== undefined) {
          const oldVal = runningState.payment_method;
          if (oldVal === undefined || oldVal !== c.payment_method) {
            diffs.push({
              label: 'Payment Method',
              oldValueText: oldVal ? String(oldVal) : null,
              newValueText: String(c.payment_method),
            });
          }
          runningState.payment_method = c.payment_method;
        }

        if (c.description !== undefined) {
          const oldVal = runningState.description;
          if (oldVal === undefined || (oldVal || '') !== (c.description || '')) {
            diffs.push({
              label: 'Description',
              oldValueText: oldVal ? String(oldVal) : null,
              newValueText: String(c.description),
            });
          }
          runningState.description = c.description;
        }

        if (c.transaction_type !== undefined) {
          const oldVal = runningState.transaction_type;
          if (oldVal === undefined || oldVal !== c.transaction_type) {
            diffs.push({
              label: 'Type',
              oldValueText: oldVal ? String(oldVal) : null,
              newValueText: String(c.transaction_type),
            });
          }
          runningState.transaction_type = c.transaction_type;
        }

        if (c.paid_by !== undefined) {
          const oldVal = runningState.paid_by;
          const isDifferent =
            oldVal === undefined || JSON.stringify(oldVal) !== JSON.stringify(c.paid_by);
          if (isDifferent) {
            diffs.push({
              label: 'Paid By',
              oldValueText: null,
              newValueText: 'Payer details updated',
            });
          }
          runningState.paid_by = c.paid_by;
        }

        if (c.split_details !== undefined) {
          const oldVal = runningState.split_details;
          const isDifferent =
            oldVal === undefined || JSON.stringify(oldVal) !== JSON.stringify(c.split_details);
          if (isDifferent) {
            diffs.push({
              label: 'Splits',
              oldValueText: null,
              newValueText: 'Split method/shares updated',
            });
          }
          runningState.split_details = c.split_details;
        }
      }

      processed.push({
        ...record,
        diffs,
      });
    }

    return processed.reverse();
  }, [rawHistoryRecords]);

  return (
    <AppBottomSheet
      sheetRef={sheetRef}
      snapPoints={['75%', '90%']}
      title="Update History"
      disableBottomSheetView={true}>
      <View className="mt-4 flex-1">
        {isLoading ? (
          <View className="flex-1 items-center justify-center py-10">
            <ActivityIndicator size="large" />
          </View>
        ) : error ? (
          <View className="flex-1 items-center justify-center py-10">
            <Text className="text-muted-foreground text-center">Failed to load history.</Text>
          </View>
        ) : processedHistoryRecords.length === 0 ? (
          <View className="flex-1 items-center justify-center py-10">
            <Text className="text-muted-foreground text-center">
              No history found for this transaction.
            </Text>
          </View>
        ) : (
          <BottomSheetScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 40 }}
            refreshControl={
              <RefreshControl
                refreshing={isRefetching}
                onRefresh={refetch}
                tintColor={isDark ? colors.dark.foreground : colors.primary}
                colors={[colors.primary]}
              />
            }>
            {processedHistoryRecords.map((record, index) => {
              const formattedTime = (() => {
                try {
                  const d = record.timestamp ? new Date(record.timestamp) : new Date();
                  return isNaN(d.getTime()) ? '' : format(d, 'dd MMM yyyy, hh:mm a');
                } catch {
                  return '';
                }
              })();
              const isLast = index === processedHistoryRecords.length - 1;
              const isMe = record.changed_by === myId;

              return (
                <View key={record.id} className="flex-row">
                  {/* Timeline Line & Dot */}
                  <View className="mr-4 items-center">
                    <View
                      className={`h-3 w-3 rounded-full ${index === 0 ? 'bg-primary' : 'bg-muted-foreground/30'} mt-1`}
                    />
                    {!isLast && <View className="bg-border/40 my-1 w-0.5 flex-1" />}
                  </View>

                  {/* Content */}
                  <View className="flex-1 pb-6">
                    <View className="mb-1 flex-row items-start justify-between">
                      <Text size="l2" className="text-foreground font-bold">
                        {isMe ? 'You' : 'A member'}
                      </Text>
                      <Text size="l2" className="text-muted-foreground ml-2">
                        {formattedTime}
                      </Text>
                    </View>

                    <View className="bg-muted/50 border-border/20 mt-1 rounded-sm border p-3">
                      <View className="mb-1.5 flex-row items-center">
                        <Ionicons
                          name={
                            record.action === 'CREATE'
                              ? 'add-circle'
                              : record.action === 'UPDATE'
                                ? 'pencil'
                                : 'trash'
                          }
                          size={14}
                          color={isDark ? colors.dark.mutedForeground : colors.mutedForeground}
                          className="mr-1.5"
                        />
                        <Text
                          size="l2"
                          className="text-muted-foreground font-bold tracking-widest uppercase">
                          {record.action} {record.update_source === 'AI' ? 'via AI' : ''}
                        </Text>
                      </View>

                      {record.action === 'UPDATE' && (
                        <View className="mt-1 space-y-1">
                          {record.diffs.length > 0 ? (
                            record.diffs.map((diff, dIdx) => (
                              <View key={dIdx} className="my-0.5 flex-row flex-wrap items-center">
                                <Text
                                  size="l2"
                                  className="text-muted-foreground mr-1.5 font-medium">
                                  {diff.label}:
                                </Text>
                                {diff.oldValueText && (
                                  <View className="mr-1.5 flex-row items-center">
                                    <Text
                                      size="l2"
                                      className="text-muted-foreground/70 mr-1 line-through">
                                      {diff.oldValueText}
                                    </Text>
                                    <Ionicons
                                      name="arrow-forward"
                                      size={11}
                                      color={
                                        isDark
                                          ? colors.dark.mutedForeground
                                          : colors.mutedForeground
                                      }
                                    />
                                  </View>
                                )}
                                <Text size="l2" className="text-foreground font-semibold">
                                  {diff.newValueText}
                                </Text>
                              </View>
                            ))
                          ) : (
                            <Text size="l2" className="text-muted-foreground italic">
                              Minor details updated
                            </Text>
                          )}
                        </View>
                      )}

                      {record.action === 'CREATE' && (
                        <View className="mt-1">
                          <Text size="l2" className="text-foreground leading-5">
                            Transaction created
                            {record.changes?.amount
                              ? ` for ₹${formatNumber(record.changes.amount)}`
                              : ''}
                          </Text>
                        </View>
                      )}

                      {record.ai_command_text && (
                        <Text size="l2" className="text-primary mt-2 italic">
                          &quot;{record.ai_command_text}&quot;
                        </Text>
                      )}
                    </View>
                  </View>
                </View>
              );
            })}
          </BottomSheetScrollView>
        )}
      </View>
    </AppBottomSheet>
  );
};
