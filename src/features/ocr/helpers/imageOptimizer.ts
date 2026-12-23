import * as FileSystem from 'expo-file-system/legacy';
import * as ImageManipulator from 'expo-image-manipulator';
import { logger } from '@/core/lib/logger';

const TWO_MB = 2 * 1024 * 1024; // 2 MB in bytes (2,097,152 bytes)

/**
 * Image Size Optimizer for OCR:
 * - If file size <= 2MB: RETURNS ORIGINAL UNCOMPRESSED IMAGE (Quality 1.0, 0 compression).
 * - If file size > 2MB or URI size info unavailable (e.g. content:// or ph://): Safe resize to width 2400.
 */
export const optimizeImageForOcr = async (imageUri: string): Promise<string> => {
  try {
    const fileInfo = await FileSystem.getInfoAsync(imageUri);
    
    // If size unavailable (e.g., content:// or ph:// URIs), run safe manipulation to prevent RAM OOM
    if (!fileInfo.exists || !fileInfo.size) {
      logger.info('[IMAGE OPTIMIZER] File size info unavailable (content/ph URI). Performing safe width 2400 resize...');
      const manipResult = await ImageManipulator.manipulateAsync(
        imageUri,
        [{ resize: { width: 2400 } }],
        { compress: 0.85, format: ImageManipulator.SaveFormat.JPEG }
      );
      return manipResult.uri;
    }

    const sizeMB = fileInfo.size / (1024 * 1024);

    // 1. If size is <= 2MB, do NOT compress! Keep 100% full original quality.
    if (fileInfo.size <= TWO_MB) {
      logger.info(`[IMAGE OPTIMIZER] Image size is ${sizeMB.toFixed(2)} MB (<= 2MB). SKIPPING COMPRESSION (100% Original Quality).`);
      return imageUri;
    }

    // 2. If size is > 2MB, compress dynamically to land in 1MB - 2MB range
    logger.info(`[IMAGE OPTIMIZER] Image size is ${sizeMB.toFixed(2)} MB (> 2MB). COMPRESSING to 1MB-2MB target range...`);

    let compressionQuality = 0.85;
    if (sizeMB > 10) compressionQuality = 0.70;
    else if (sizeMB > 5) compressionQuality = 0.80;

    const manipResult = await ImageManipulator.manipulateAsync(
      imageUri,
      [{ resize: { width: 2400 } }],
      { compress: compressionQuality, format: ImageManipulator.SaveFormat.JPEG }
    );

    const compressedInfo = await FileSystem.getInfoAsync(manipResult.uri);
    if (compressedInfo.exists && compressedInfo.size) {
      const newSizeMB = compressedInfo.size / (1024 * 1024);
      logger.info(`[IMAGE OPTIMIZER] Successfully compressed: ${sizeMB.toFixed(2)} MB -> ${newSizeMB.toFixed(2)} MB`);
    }

    return manipResult.uri;
  } catch (error) {
    logger.error('[IMAGE OPTIMIZER] Error optimizing image, fallback to original:', error);
    return imageUri;
  }
};

/**
 * Cleanup helper for temporary OCR images created in cacheDirectory
 */
export const cleanupTempOcrImage = async (uri?: string | null) => {
  if (!uri) return;
  try {
    if (uri.includes(FileSystem.cacheDirectory || 'ImageManipulator')) {
      await FileSystem.deleteAsync(uri, { idempotent: true });
      logger.info('[IMAGE OPTIMIZER] Successfully cleaned up temporary OCR image:', uri);
    }
  } catch (error) {
    logger.info('[IMAGE OPTIMIZER] Ignored error during temp image cleanup:', error);
  }
};

