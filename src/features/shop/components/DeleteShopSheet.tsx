import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/atoms/Button';
import { Input } from '@/components/ui/atoms/Input';
import { Text } from '@/components/ui/atoms/Text';
import { KeyboardSheet } from '@/components/ui/modals/KeyboardSheet';
import { useTheme } from '@/core/hooks/useTheme';
import { useAuthStore } from '@/core/store/auth.store';
import type { Shop } from '@/types/pos';

interface DeleteShopSheetProps {
  visible: boolean;
  shop: Shop | null;
  isDeleting: boolean;
  onClose: () => void;
  onConfirmDelete: (confirmName: string) => Promise<void>;
}

export const DeleteShopSheet: React.FC<DeleteShopSheetProps> = ({
  visible,
  shop,
  isDeleting,
  onClose,
  onConfirmDelete,
}) => {
  const { colors } = useTheme();
  const userPhone = useAuthStore((s) => s.user?.phone);
  const [confirmText, setConfirmText] = useState('');

  useEffect(() => {
    if (!visible) setConfirmText('');
  }, [visible]);

  const expectedName = (shop?.name ?? '').trim();
  const isMatched =
    expectedName.length > 0 && confirmText.trim().toLowerCase() === expectedName.toLowerCase();

  const counts = shop?.data_counts ?? {};
  const totalRecords = Object.values(counts).reduce((acc, n) => acc + (n || 0), 0);

  return (
    <KeyboardSheet
      visible={visible}
      onClose={onClose}
      header={
        <View className="mb-3 flex-row items-center justify-between border-b border-border/60 pb-3">
          <Text size="s2" className="font-bold text-error">
            Delete Shop Only
          </Text>
          <Pressable
            onPress={onClose}
            hitSlop={8}
            className="h-9 w-9 items-center justify-center rounded-full bg-muted active:opacity-70">
            <Ionicons name="close" size={18} color={colors.foreground} />
          </Pressable>
        </View>
      }>
      <View className="gap-4 pb-1">
        <View className="gap-1.5 rounded-2xl border border-error/30 bg-error-soft p-3.5">
          <Text size="p2" className="font-bold text-foreground">
            Delete &ldquo;{expectedName}&rdquo;?
          </Text>
          <Text size="c1" variant="muted">
            {totalRecords > 0
              ? `${totalRecords} record(s) (products, bills, parties, expenses) of this shop will be removed.`
              : 'This shop has no business records yet.'}
          </Text>
        </View>

        <View className="flex-row items-start gap-2.5 rounded-2xl border border-primary/30 bg-emerald-soft p-3.5">
          <Ionicons name="shield-checkmark" size={20} color={colors.primary} />
          <View className="flex-1">
            <Text size="c1" className="font-bold text-foreground">
              Your account stays 100% SAFE
            </Text>
            <Text size="c1" variant="muted" className="mt-0.5">
              Sirf yeh dukaan delete hogi. Aapka login account{userPhone ? ` (${userPhone})` : ''} aur baaki dukane safe rahengi.
            </Text>
          </View>
        </View>

        <View className="gap-1.5">
          <Text size="l1" className="font-semibold text-foreground">
            Type &ldquo;{expectedName}&rdquo; to confirm
          </Text>
          <Input
            value={confirmText}
            onChangeText={setConfirmText}
            placeholder={expectedName || 'Shop name'}
            autoCapitalize="none"
          />
        </View>

        <View className="gap-2 pt-1">
          <Button
            variant="danger"
            label={isDeleting ? 'Deleting...' : 'Delete Shop Permanently'}
            loading={isDeleting}
            disabled={!isMatched || isDeleting}
            onPress={() => void onConfirmDelete(confirmText.trim())}
          />
          <Button variant="outline" label="Cancel" onPress={onClose} disabled={isDeleting} />
        </View>
      </View>
    </KeyboardSheet>
  );
};
