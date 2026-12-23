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
 * Quick-access POS launcher shown when long-pressing the center Scan FAB.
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
        label: 'Quick Add Loose Item',
        subLabel: 'Add sugar, dal or unbarcoded item fast',
        icon: 'flash-outline',
        tone: 'primary',
        onPress: () => navigateAndClose(() => router.push(routes.billing.quickAdd)),
      },
      {
        label: 'Scan Purchase Bill (OCR)',
        subLabel: 'Capture supplier invoice photo to stock-in',
        icon: 'document-text-outline',
        tone: 'investment',
        badgeLabel: 'OCR',
        badgeTone: 'investment',
        onPress: () => navigateAndClose(() => router.push(routes.purchases.ocr())),
      },
      {
        label: 'Add New Product',
        subLabel: 'Barcode lookup or manual SKU entry',
        icon: 'cube-outline',
        tone: 'loan',
        onPress: () => navigateAndClose(() => router.push(routes.products.form())),
      },
      {
        label: 'Scan Supplier Invoice QR',
        subLabel: 'Import Smart JSON QR invoice into stock',
        icon: 'qr-code-outline',
        tone: 'settlement',
        onPress: () => navigateAndClose(() => router.push(routes.qr.scan)),
      },
    ],
    [navigateAndClose, router]
  );

  return (
    <AppModal
      visible={visible}
      onClose={onClose}
      title="Quick POS Actions"
      position="bottom"
      className="rounded-2xl">
      <Text variant="muted" size="p2" className="mb-3">
        Hold Scan anytime to jump straight to these actions
      </Text>

      <View className="border-border bg-card overflow-hidden rounded-2xl border p-1">
        {shortcutItems.map((item, index) => (
          <React.Fragment key={item.label}>
            <MenuRow {...item} />
            {index < shortcutItems.length - 1 && <View className="bg-border mx-3 h-px" />}
          </React.Fragment>
        ))}
      </View>

      <View className="mt-4">
        <Button
          label="Scan & Create Bill"
          variant="primary"
          onPress={() => navigateAndClose(() => router.push(routes.billing.scan))}
          className="w-full"
        />
      </View>
    </AppModal>
  );
};

export const QuickCaptureSheet = memo(QuickCaptureSheetComponent);
