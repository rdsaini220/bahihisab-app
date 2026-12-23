import { NativeModules, Platform, Share } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import { notifeeService } from '@/features/notifications/services/notifeeService';

import { BRAND_CONFIG } from '@/core/config/brand';

interface BahiHisabDownloadsNativeModule {
  saveToDownloads: (
    content: string,
    fileName: string,
    mimeType: string,
    isBase64: boolean
  ) => Promise<{ uri: string; relativePath: string; notificationShown?: boolean }>;
  openDownloadedFile?: (uriString: string, mimeType: string) => Promise<boolean>;
}

const nativeDownloads = NativeModules.BahiHisabDownloads as
  | BahiHisabDownloadsNativeModule
  | undefined;

export interface SaveAndShareFileOptions {
  /** Plain text or base64 content depending on encoding */
  content: string;
  fileName: string;
  mimeType: string;
  dialogTitle?: string;
  encoding?: 'utf8' | 'base64';
}

export interface SaveAndShareFileResult {
  saved: boolean;
  cancelled?: boolean;
  fileUri?: string;
  relativePath?: string;
  notificationShown?: boolean;
}

/**
 * Exports a real file with zero runtime storage permissions:
 * - Android 10+ (API 29+): writes directly to public `Downloads/BahiHisab/` via
 *   `MediaStore.Downloads` (`BahiHisabDownloads` native module) — no permission popup or picker.
 * - Android < 10 or older dev-client fallback: uses `StorageAccessFramework`.
 * - iOS: saves in app Documents (visible in Files app via UIFileSharingEnabled) & opens Share sheet.
 */
async function showDownloadFallbackNotification(
  fileName: string,
  relativePath?: string
): Promise<boolean> {
  try {
    await notifeeService.displayLocalNotification({
      title: fileName,
      body: relativePath ? `Saved to ${relativePath}` : 'Download complete',
      data: { type: 'FILE_DOWNLOAD', file_name: fileName },
    });
    return true;
  } catch {
    return false;
  }
}

export async function saveAndShareFile({
  content,
  fileName,
  mimeType,
  dialogTitle,
  encoding = 'utf8',
}: SaveAndShareFileOptions): Promise<SaveAndShareFileResult> {
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const isBase64 = encoding === 'base64';
  const fsEncoding = isBase64 ? FileSystem.EncodingType.Base64 : FileSystem.EncodingType.UTF8;

  if (Platform.OS === 'android') {
    if (nativeDownloads?.saveToDownloads) {
      try {
        const res = await nativeDownloads.saveToDownloads(content, safeName, mimeType, isBase64);
        const relativePath =
          res.relativePath || `Downloads/${BRAND_CONFIG.downloadsFolder}/${safeName}`;
        let notificationShown = Boolean(res.notificationShown);
        if (!notificationShown) {
          notificationShown = await showDownloadFallbackNotification(safeName, relativePath);
        }
        return {
          saved: true,
          fileUri: res.uri,
          relativePath,
          notificationShown,
        };
      } catch (err: unknown) {
        const code = (err as { code?: string })?.code;
        if (code !== 'LEGACY_ANDROID_SAF_REQUIRED') {
          throw err;
        }
      }
    }

    const permissions = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
    if (!permissions.granted) {
      return { saved: false, cancelled: true };
    }

    const targetUri = await FileSystem.StorageAccessFramework.createFileAsync(
      permissions.directoryUri,
      safeName,
      mimeType
    );
    await FileSystem.writeAsStringAsync(targetUri, content, { encoding: fsEncoding });
    const notificationShown = await showDownloadFallbackNotification(safeName);
    return { saved: true, fileUri: targetUri, notificationShown };
  }

  const baseDir = FileSystem.documentDirectory || FileSystem.cacheDirectory;
  if (!baseDir) {
    throw new Error('Local file storage is unavailable on this device.');
  }

  const localUri = `${baseDir}${safeName}`;
  await FileSystem.writeAsStringAsync(localUri, content, { encoding: fsEncoding });

  const shareResult = await Share.share({
    url: localUri,
    title: dialogTitle || safeName,
  });
  if (shareResult.action === Share.dismissedAction) {
    return { saved: false, cancelled: true };
  }
  const relativePath = `On My iPhone/${BRAND_CONFIG.downloadsFolder}/${safeName}`;
  const notificationShown = await showDownloadFallbackNotification(safeName, relativePath);
  return { saved: true, fileUri: localUri, relativePath, notificationShown };
}

/**
 * Opens an exported Android MediaStore file directly via ACTION_VIEW chooser.
 */
export async function openExportedFile(fileUri: string, mimeType: string): Promise<boolean> {
  if (Platform.OS !== 'android' || !nativeDownloads?.openDownloadedFile) {
    return false;
  }
  return nativeDownloads.openDownloadedFile(fileUri, mimeType);
}
