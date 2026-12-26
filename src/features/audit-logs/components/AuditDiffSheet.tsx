import React from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/components/ui/atoms/Text';
import { useTheme } from '@/core/hooks/useTheme';
import type { ShopAuditLogItem } from '../api/useAuditLogsApi';

interface AuditDiffSheetProps {
  item: ShopAuditLogItem | null;
  onClose: () => void;
}

function fmtVal(val: unknown): string {
  if (val === null || val === undefined || val === '') return '—';
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  if (typeof val === 'object') return JSON.stringify(val);
  return String(val);
}

function fmtKey(key: string): string {
  return key.replace(/_/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export const AuditDiffSheet: React.FC<AuditDiffSheetProps> = ({ item, onClose }) => {
  const { colors } = useTheme();
  if (!item) return null;

  const before = item.before_state ?? {};
  const after = item.after_state ?? {};
  const allKeys = Array.from(new Set([...Object.keys(before), ...Object.keys(after)]));
  const when = item.created_at
    ? new Date(item.created_at).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';

  return (
    <Modal visible={Boolean(item)} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable className="flex-1 justify-end bg-black/50" onPress={onClose}>
        <Pressable
          className="max-h-[82%] rounded-t-3xl border-t border-border bg-card px-5 pb-8 pt-4"
          onPress={(e) => e.stopPropagation()}>
          <View className="mb-3 self-center h-1 w-10 rounded-full bg-border" />

          <View className="mb-4 flex-row items-start justify-between gap-3">
            <View className="min-w-0 flex-1">
              <Text size="c1" variant="primary" className="font-bold uppercase tracking-wider">
                {item.event_category} • {item.action.replace(/_/g, ' ')}
              </Text>
              <Text size="s2" className="mt-1 font-extrabold text-foreground">
                {item.summary || item.action.replace(/_/g, ' ')}
              </Text>
              <Text size="c1" variant="muted" className="mt-1">
                {item.actor_name || 'Shop Member'}
                {item.actor_role ? ` (${item.actor_role})` : ''} • {when}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={8}
              className="h-9 w-9 items-center justify-center rounded-full bg-muted active:opacity-70">
              <Ionicons name="close" size={18} color={colors.foreground} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {allKeys.length === 0 ? (
              <View className="rounded-2xl border border-border/60 bg-muted/40 p-4">
                <Text size="p2" variant="muted" className="text-center">
                  No field changes recorded for this event.
                </Text>
              </View>
            ) : (
              <View className="overflow-hidden rounded-2xl border border-border/60">
                <View className="flex-row border-b border-border/60 bg-muted/60 px-3 py-2">
                  <Text size="c1" className="w-[34%] font-bold uppercase text-muted-foreground">
                    Field
                  </Text>
                  <Text size="c1" className="w-[33%] font-bold uppercase text-muted-foreground">
                    Before
                  </Text>
                  <Text size="c1" className="w-[33%] font-bold uppercase text-muted-foreground">
                    After
                  </Text>
                </View>
                {allKeys.map((key, idx) => {
                  const bVal = fmtVal(before[key]);
                  const aVal = fmtVal(after[key]);
                  const changed = bVal !== aVal && Object.keys(before).length > 0;
                  return (
                    <View
                      key={key}
                      className={`flex-row items-start px-3 py-2.5 ${idx > 0 ? 'border-t border-border/40' : ''} ${changed ? 'bg-emerald-soft/40' : 'bg-card'}`}>
                      <Text size="c1" className="w-[34%] pr-1 font-semibold text-foreground">
                        {fmtKey(key)}
                      </Text>
                      <Text size="c1" variant="muted" className="w-[33%] pr-1">
                        {bVal}
                      </Text>
                      <Text
                        size="c1"
                        className={`w-[33%] font-bold ${changed ? 'text-primary' : 'text-foreground'}`}>
                        {aVal}
                      </Text>
                    </View>
                  );
                })}
              </View>
            )}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
};
