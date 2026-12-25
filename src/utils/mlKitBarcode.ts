import * as ImagePicker from 'expo-image-picker';

export interface MlKitDetectedCode {
  value: string;
  format?: string;
}

/**
 * Scans barcodes / QR codes from a gallery image using Google ML Kit
 * (`@react-native-ml-kit/barcode-scanning`). Free, offline, zero API key.
 * Gracefully returns null if the native module isn't linked in the current binary.
 */
export async function scanBarcodeFromGalleryImage(): Promise<MlKitDetectedCode[] | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 1,
  });

  if (result.canceled || !result.assets?.[0]?.uri) {
    return null;
  }

  const uri = result.assets[0].uri;

  try {
    // Lazy require avoids crashing if opened in Expo Go without native rebuild
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('@react-native-ml-kit/barcode-scanning') as {
      default?: {
        scan: (imageUrl: string) => Promise<Array<{ value?: string; format?: number | string }>>;
      };
    };
    const scanner = mod.default;
    if (!scanner?.scan) {
      throw new Error('ML_KIT_UNAVAILABLE');
    }

    const barcodes = await scanner.scan(uri);
    return barcodes
      .map((b) => ({
        value: typeof b.value === 'string' ? b.value.trim() : '',
        format: b.format !== undefined ? String(b.format) : undefined,
      }))
      .filter((b) => b.value.length > 0);
  } catch (err) {
    const message = err instanceof Error ? err.message : '';
    if (message === 'ML_KIT_UNAVAILABLE') {
      throw err;
    }
    throw new Error('ML_KIT_UNAVAILABLE');
  }
}
