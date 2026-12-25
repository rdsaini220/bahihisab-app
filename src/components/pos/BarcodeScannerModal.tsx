import React, { useCallback, useRef, useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { toast } from '@/components/primitives/toast';
import { Button } from '@/components/ui/atoms/Button';
import { Text } from '@/components/ui/atoms/Text';
import { useTheme } from '@/core/hooks/useTheme';
import { scanBarcodeFromGalleryImage } from '@/utils/mlKitBarcode';
import { classifyScannedCode } from '@/utils/scannerClassifier';

export const PRODUCT_BARCODE_TYPES = [
  'ean13',
  'ean8',
  'upc_a',
  'upc_e',
  'code128',
  'code39',
  'code93',
  'itf14',
  'codabar',
  'qr',
  'datamatrix',
  'pdf417',
] as const;

interface BarcodeScannerModalProps {
  visible: boolean;
  title?: string;
  onClose: () => void;
  onBarcodeDetected: (barcode: string) => void;
}

/**
 * Reusable Product Barcode Scanner Modal (Google ML Kit on Android + Vision on iOS).
 * Includes Gallery Photo Scan via `@react-native-ml-kit/barcode-scanning`.
 * Strictly rejects BahiHisab Smart Invoice JSON QRs and UPI payment QRs.
 */
export const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({
  visible,
  title = 'Scan Product Barcode',
  onClose,
  onBarcodeDetected,
}) => {
  const { colors } = useTheme();
  const [permission, requestPermission] = useCameraPermissions();
  const [torch, setTorch] = useState(false);
  const scanLockRef = useRef(0);

  const handleRawCode = useCallback(
    (raw: string) => {
      const classified = classifyScannedCode(raw);
      if (classified.kind === 'smart_invoice_qr') {
        toast.info('This is a Smart Invoice QR — use Scan Supplier QR instead.');
        return;
      }
      if (classified.kind === 'upi_qr') {
        toast.info('This is a UPI payment QR — scan a product barcode.');
        return;
      }
      if (classified.kind !== 'product_barcode') {
        toast.info('Could not read a valid product barcode.');
        return;
      }
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onBarcodeDetected(classified.barcode);
      onClose();
    },
    [onBarcodeDetected, onClose]
  );

  const handleCameraScanned = useCallback(
    ({ data }: { data: string }) => {
      const now = Date.now();
      if (now - scanLockRef.current < 1200) return;
      scanLockRef.current = now;
      handleRawCode(data);
    },
    [handleRawCode]
  );

  const handleGalleryScan = useCallback(async () => {
    try {
      const detected = await scanBarcodeFromGalleryImage();
      if (detected === null) return;
      if (detected.length === 0) {
        toast.info('No barcode found in the selected image.');
        return;
      }
      handleRawCode(detected[0].value);
    } catch {
      toast.error('Gallery barcode scan requires a rebuilt app (npm run dev:android).');
    }
  }, [handleRawCode]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 bg-secondary">
        {permission?.granted ? (
          <CameraView
            style={{ flex: 1 }}
            enableTorch={torch}
            onBarcodeScanned={handleCameraScanned}
            barcodeScannerSettings={{ barcodeTypes: [...PRODUCT_BARCODE_TYPES] }}
          />
        ) : (
          <View className="flex-1 items-center justify-center gap-4 px-6">
            <Ionicons name="camera-outline" size={44} color={colors.highlight} />
            <Text size="p1" className="text-center font-semibold text-white">
              Camera permission is required to scan product barcodes.
            </Text>
            <Button label="Allow Camera" onPress={() => void requestPermission()} />
          </View>
        )}

        {/* Viewfinder Brackets */}
        <View pointerEvents="none" className="absolute inset-0 items-center justify-center">
          <View className="h-44 w-72">
            <View className="absolute left-0 top-0 h-8 w-8 rounded-tl-xl border-l-4 border-t-4 border-highlight" />
            <View className="absolute right-0 top-0 h-8 w-8 rounded-tr-xl border-r-4 border-t-4 border-highlight" />
            <View className="absolute bottom-0 left-0 h-8 w-8 rounded-bl-xl border-b-4 border-l-4 border-highlight" />
            <View className="absolute bottom-0 right-0 h-8 w-8 rounded-br-xl border-b-4 border-r-4 border-highlight" />
          </View>
          <Text size="c1" className="mt-5 rounded-full bg-black/60 px-4 py-1.5 text-white">
            Align barcode inside the frame (EAN, UPC, Code128)
          </Text>
        </View>

        {/* Top Bar */}
        <View className="absolute left-4 right-4 top-12 flex-row items-center justify-between">
          <Pressable
            onPress={onClose}
            className="h-11 w-11 items-center justify-center rounded-full bg-black/55 active:opacity-75">
            <Ionicons name="close" size={22} color={colors.white} />
          </Pressable>
          <Text size="p1" className="font-bold text-white">
            {title}
          </Text>
          <Pressable
            onPress={() => setTorch((t) => !t)}
            className="h-11 w-11 items-center justify-center rounded-full bg-black/55 active:opacity-75">
            <Ionicons name={torch ? 'flash' : 'flash-outline'} size={20} color={colors.white} />
          </Pressable>
        </View>

        {/* Bottom Gallery Photo Scan (Google ML Kit) */}
        <View className="absolute bottom-10 left-6 right-6 items-center">
          <Pressable
            onPress={() => void handleGalleryScan()}
            className="min-h-12 flex-row items-center gap-2 rounded-full bg-highlight px-6 active:opacity-80">
            <Ionicons name="image-outline" size={18} color={colors.highlightForeground} />
            <Text size="p2" className="font-bold text-highlight-foreground">
              Scan from Gallery Photo
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};
