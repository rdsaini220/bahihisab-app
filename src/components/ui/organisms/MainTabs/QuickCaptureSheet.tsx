import React, { memo, useCallback, useMemo } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';

import { routes } from '@/core/navigation/routes';
import { AppModal } from '@/components/primitives/modal/AppModal';
import { Button } from '@/components/ui/atoms/Button';
import { MenuRow, MenuRowProps } from '@/components/ui/molecules/MenuRow';
import { Text } from '@/components/ui/atoms/Text';

interface QuickCaptureSheetProps {
  visible: boolean;
  onClose: () => void;
}

/**
 * Quick-access launcher shown when long-pressing the center `+` FAB.
 * Strictly routes to direct standalone actions without forcing a duplicate group picker.
 */
const QuickCaptureSheetComponent: React.FC<QuickCaptureSheetProps> = ({ visible, onClose }) => {
  const router = useRouter();

  const navigateAndClose = useCallback(
    (action: () => void) => {
      onClose();
      action();
    },
    [onClose]
  );

  const shortcutItems = useMemo<MenuRowProps[]>(
    () => [
      {
        label: 'Scan Bill or UPI',
        subLabel: 'Auto-fill amount from receipt photo',
        icon: 'scan-outline',
        tone: 'investment',
        badgeLabel: 'OCR',
        badgeTone: 'investment',
        onPress: () => navigateAndClose(() => router.push(routes.ocr())),
      },
      {
        label: 'New Group',
        subLabel: 'Create trip, flat, or shared expense space',
        icon: 'people-outline',
        tone: 'loan',
        onPress: () => navigateAndClose(() => router.push(routes.group.create)),
      },
      {
        label: 'Add Friend',
        subLabel: 'Select contact for 1-to-1 split & ledger',
        icon: 'person-add-outline',
        tone: 'settlement',
        onPress: () =>
          navigateAndClose(() => router.push(routes.contacts.list({ mode: 'addFriend' }))),
      },
      {
        label: 'Ask BahiAI',
        subLabel: 'Get insights, balances & log via chat',
        imageIcon: require('@/assets/images/tab-icons/bot.png'),
        tone: 'primary',
        badgeLabel: 'AI',
        badgeTone: 'primary',
        onPress: () => navigateAndClose(() => router.push(routes.tabs.ai)),
      },
    ],
    [navigateAndClose, router]
  );

  return (
    <AppModal
      visible={visible}
      onClose={onClose}
      title="Quick Shortcuts"
      position="bottom"
      className="rounded-2xl">
      <Text variant="muted" size="p2" className="mb-3 text-xs">
        Hold + anytime to jump straight to these actions
      </Text>

      <View className="border-border/40 bg-background/60 overflow-hidden rounded-2xl border p-1">
        {shortcutItems.map((item, index) => (
          <React.Fragment key={item.label}>
            <MenuRow {...item} />
            {index < shortcutItems.length - 1 && <View className="bg-border/30 mx-3 h-px" />}
          </React.Fragment>
        ))}
      </View>

      <View className="mt-4">
        <Button
          label="Add Regular Expense"
          variant="primary"
          onPress={() => navigateAndClose(() => router.push(routes.transaction.add()))}
          className="w-full"
        />
      </View>
    </AppModal>
  );
};

export const QuickCaptureSheet = memo(QuickCaptureSheetComponent);
