import * as ImagePicker from 'expo-image-picker';
import { toast } from '@/components/primitives/toast';
import type { LocalImageAsset } from '@/types/pos';

/** Max raw upload size before backend Pillow WebP compression (5 MB). */
export const MAX_PRODUCT_IMAGE_BYTES = 5 * 1024 * 1024;

export async function pickProductImage(
  source: 'camera' | 'gallery'
): Promise<LocalImageAsset | null> {
  try {
    if (source === 'camera') {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        toast.error('Camera permission is required to click a product photo.');
        return null;
      }
      const res = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.78,
      });
      if (res.canceled || !res.assets?.[0]) return null;
      const asset = res.assets[0];
      if (asset.fileSize && asset.fileSize > MAX_PRODUCT_IMAGE_BYTES) {
        toast.error('Product image must be 5 MB or smaller.');
        return null;
      }
      return {
        uri: asset.uri,
        fileName: asset.fileName ?? 'product.jpg',
        mimeType: asset.mimeType ?? 'image/jpeg',
      };
    }

    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      toast.error('Gallery permission is required to pick a product photo.');
      return null;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.78,
    });
    if (res.canceled || !res.assets?.[0]) return null;
    const asset = res.assets[0];
    if (asset.fileSize && asset.fileSize > MAX_PRODUCT_IMAGE_BYTES) {
      toast.error('Product image must be 5 MB or smaller.');
      return null;
    }
    return {
      uri: asset.uri,
      fileName: asset.fileName ?? 'product.jpg',
      mimeType: asset.mimeType ?? 'image/jpeg',
    };
  } catch {
    toast.error('Could not open image picker.');
    return null;
  }
}
