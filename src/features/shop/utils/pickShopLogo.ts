import * as ImagePicker from 'expo-image-picker';
import { toast } from '@/components/primitives/toast';
import type { LocalImageAsset } from '@/types/pos';

const MAX_LOGO_BYTES = 2 * 1024 * 1024;

export async function pickShopLogo(source: 'gallery' | 'camera'): Promise<LocalImageAsset | null> {
  try {
    if (source === 'camera') {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        toast.error('Camera permission is required to capture a shop logo.');
        return null;
      }
      const res = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.75,
      });
      if (res.canceled || !res.assets?.[0]) return null;
      const asset = res.assets[0];
      if (asset.fileSize && asset.fileSize > MAX_LOGO_BYTES) {
        toast.error('Logo must be 2 MB or smaller.');
        return null;
      }
      return {
        uri: asset.uri,
        fileName: asset.fileName ?? 'shop-logo.jpg',
        mimeType: asset.mimeType ?? 'image/jpeg',
      };
    }

    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      toast.error('Gallery permission is required to pick a shop logo.');
      return null;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.75,
    });
    if (res.canceled || !res.assets?.[0]) return null;
    const asset = res.assets[0];
    if (asset.fileSize && asset.fileSize > MAX_LOGO_BYTES) {
      toast.error('Logo must be 2 MB or smaller.');
      return null;
    }
    return {
      uri: asset.uri,
      fileName: asset.fileName ?? 'shop-logo.jpg',
      mimeType: asset.mimeType ?? 'image/jpeg',
    };
  } catch {
    toast.error('Could not open image picker.');
    return null;
  }
}
