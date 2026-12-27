import React, { memo, useCallback, useMemo } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';

import { PERMISSIONS, checkShopPermission, useCan } from '@/core/authorization';
import { useInventoryMode } from '@/core/hooks/useInventoryMode';
import { routes } from '@/core/navigation/routes';
import { useShopStore } from '@/core/store/shop.store';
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
  const role = useShopStore((s) => s.activeShopRole);
  const permissions = useShopStore((s) => s.permissions);
  const canCreateBill = useCan(PERMISSIONS.CREATE_BILL);
  const { isBillingOnly } = useInventoryMode();

  const navigateAndClose = useCallback(
    (action: () => void) => {
      onClose();
      action();
    },
    [onClose]
  );

  const shortcutItems = useMemo<MenuRowProps[]>(() => {
    const can = (p: (typeof PERMISSIONS)[keyof typeof PERMISSIONS]) =>
      checkShopPermission(role, permissions, p);
    return [
      ...(can(PERMISSIONS.CREATE_BILL)
        ? [
            {
              label: 'Quick Add Item',
              subLabel: 'Add custom or unbarcoded item fast',
              icon: 'flash-outline' as const,
              tone: 'primary' as const,
              onPress: () => navigateAndClose(() => router.push(routes.billing.quickAdd)),
            },
          ]
        : []),
      ...(can(PERMISSIONS.SCAN_PURCHASE) && !isBillingOnly
        ? [
            {
              label: 'Scan Purchase Bill (OCR)',
              subLabel: 'Capture supplier invoice photo to stock-in',
              icon: 'document-text-outline' as const,
              tone: 'investment' as const,
              badgeLabel: 'OCR',
              badgeTone: 'investment' as const,
              onPress: () => navigateAndClose(() => router.push(routes.purchases.ocr())),
            },
          ]
        : []),
      ...(can(PERMISSIONS.MANAGE_STOCK)
        ? [
            {
              label: 'Add New Product',
              subLabel: 'Barcode lookup or manual SKU entry',
              icon: 'cube-outline' as const,
              tone: 'loan' as const,
              onPress: () => navigateAndClose(() => router.push(routes.products.form())),
            },
          ]
        : []),
      ...(can(PERMISSIONS.SCAN_PURCHASE) && !isBillingOnly
        ? [
            {
              label: 'Scan Supplier Invoice QR',
              subLabel: 'Import Smart JSON QR invoice into stock',
              icon: 'qr-code-outline' as const,
              tone: 'settlement' as const,
              onPress: () => navigateAndClose(() => router.push(routes.qr.scan)),
            },
          ]
        : []),
    ];
  }, [isBillingOnly, navigateAndClose, permissions, role, router]);

  return (
    <AppModal
      visible={visible}
      onClose={onClose}
      title="Quick POS Actions"
      position="bottom"
      className="rounded-2xl">
      <Text variant="muted" size="p2" className="mb-3">
        {shortcutItems.length > 0
          ? 'Hold Scan anytime to jump straight to these actions'
          : 'Is account par abhi koi quick action enabled nahi hai.'}
      </Text>

      {shortcutItems.length > 0 ? (
        <View className="border-border bg-card overflow-hidden rounded-2xl border p-1">
          {shortcutItems.map((item, index) => (
            <React.Fragment key={item.label}>
              <MenuRow {...item} />
              {index < shortcutItems.length - 1 && <View className="bg-border mx-3 h-px" />}
            </React.Fragment>
          ))}
        </View>
      ) : null}

      {canCreateBill ? (
        <View className="mt-4">
          <Button
            label="Scan & Create Bill"
            variant="primary"
            onPress={() => navigateAndClose(() => router.push(routes.billing.scan))}
            className="w-full"
          />
        </View>
      ) : null}
    </AppModal>
  );
};

export const QuickCaptureSheet = memo(QuickCaptureSheetComponent);
