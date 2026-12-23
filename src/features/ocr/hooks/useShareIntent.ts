import { useEffect, useRef, useState } from 'react';
import { routes } from '@/core/navigation/routes';
import { useNavigationContainerRef, useRouter, useRootNavigationState } from 'expo-router';
import { useShareIntentContext } from 'expo-share-intent';
import { useOcrStore } from '../store/useOcrStore';
import { logger } from '@/core/lib/logger';
import { useAuthStore } from '@/core/store/auth.store';
import * as FileSystem from 'expo-file-system/legacy';
import { parsePaymentScreenshot } from '../helpers/receiptParser';

const normalizeFileUri = (path: string) =>
  path.startsWith('/') ? `file://${path}` : path;

/**
 * Files supplied by Android/iOS shares live in a temporary provider directory.
 * Copy them to cache directory before navigating or resetting the native intent,
 * otherwise OCR can intermittently receive a missing file on cold start.
 */
const persistSharedImage = async (path: string, fileName?: string) => {
  const sourceUri = normalizeFileUri(path);
  const extension = fileName?.match(/\.[a-z0-9]+$/i)?.[0] ?? '.jpg';
  const destination = `${FileSystem.cacheDirectory}shared-ocr-${Date.now()}${extension}`;
  await FileSystem.copyAsync({ from: sourceUri, to: destination });
  return destination;
};

const isImageFile = (file?: { mimeType?: string; fileName?: string; path?: string } | null) => {
  if (!file) return false;
  if (file.mimeType && file.mimeType.toLowerCase().startsWith('image/')) return true;
  const name = file.fileName || file.path || '';
  return /\.(jpe?g|png|webp|bmp|heic|gif)$/i.test(name);
};

const ROOT_NAVIGATION_NOT_READY = 'Attempted to navigate before mounting the Root Layout component';

/**
 * Poll until React Navigation's root container is completely ready.
 * On cold-start or slower Android devices, initialization can take 2-5 seconds.
 */
const waitUntilNavigationReady = async (
  isReadyFn: () => boolean,
  maxWaitMs = 15000,
  intervalMs = 80
): Promise<boolean> => {
  const start = Date.now();
  while (Date.now() - start < maxWaitMs) {
    if (isReadyFn()) return true;
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
  return isReadyFn();
};

/**
 * Retry navigation if Expo Router is still mounting.
 */
const safeNavigateWithRetry = async (
  navigate: () => void,
  attempts = 20,
  delayMs = 150
): Promise<void> => {
  try {
    navigate();
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes(ROOT_NAVIGATION_NOT_READY) &&
      attempts > 0
    ) {
      await new Promise<void>((resolve) => setTimeout(resolve, delayMs));
      return safeNavigateWithRetry(navigate, attempts - 1, delayMs);
    }
    throw error;
  }
};

export const useGlobalShareIntent = () => {
  const router = useRouter();
  const navigationRef = useNavigationContainerRef();
  const navigationState = useRootNavigationState();
  const { hasShareIntent, shareIntent, error, resetShareIntent } = useShareIntentContext();
  const setScannedData = useOcrStore((state) => state.setScannedData);
  const [isProcessing, setIsProcessing] = useState(false);
  const { isHydrated, userToken } = useAuthStore();
  const handledIntentRef = useRef<string | null>(null);

  useEffect(() => {
    // Wait until auth state is hydrated
    if (!isHydrated) return;

    // Do not process share intents if the user is not logged in
    if (!userToken) return;

    const handleShare = async () => {
      if (!hasShareIntent) {
        handledIntentRef.current = null;
        return;
      }

      const file = shareIntent.files?.[0];
      const hasImage = isImageFile(file);
      const sharedText = shareIntent.text?.trim() || null;

      const signature = file?.path ? `${file.path}:${sharedText ?? ''}` : `text:${sharedText ?? ''}`;
      if (handledIntentRef.current === signature) return;

      // 1. Wait until navigation container is fully mounted and ready
      const isReady = await waitUntilNavigationReady(() => navigationRef.isReady());
      if (!isReady) {
        logger.warn('Share Intent: Navigation container took too long to become ready.');
        return;
      }

      // Case A: Image shared (e.g. PhonePe screenshot, Google Pay receipt, Gallery image)
      // Supports image alone OR image + accompanying text caption/message
      if (hasImage && file?.path) {
        handledIntentRef.current = signature;
        setIsProcessing(true);
        try {
          const imageUri = await persistSharedImage(file.path, file.fileName);

          // If text or caption was also shared alongside the image, pre-parse it
          if (sharedText) {
            const parsed = parsePaymentScreenshot(sharedText);
            setScannedData({
              amount: parsed?.amount ?? null,
              merchantName: parsed?.merchantName ?? null,
              date: parsed?.date ?? null,
              upiRef: parsed?.upiRef ?? null,
              appSource: parsed?.appSource && parsed.appSource !== 'Unknown' ? parsed.appSource : 'Shared Receipt',
              imageUri,
              type: parsed?.type ?? 'UNKNOWN',
              notes: [parsed?.notes, sharedText.slice(0, 1000)].filter(Boolean).join(' | '),
            });
          }

          // Replace the launcher route so its normal Home redirect cannot race
          // with resetShareIntent after the OCR screen has opened.
          await safeNavigateWithRetry(() => router.replace(routes.ocr({ sharedImageUri: imageUri })));

          // Allow the OCR screen to mount and initialize before clearing the native intent
          setTimeout(() => {
            resetShareIntent();
          }, 1500);
        } catch (shareError) {
          handledIntentRef.current = null;
          logger.error('Unable to prepare shared image for OCR:', shareError);
        } finally {
          setIsProcessing(false);
        }
      }
      // Case B: Standalone Text or SMS shared (e.g. Bank SMS, Google Pay text, WhatsApp payment message)
      else if (sharedText) {
        handledIntentRef.current = signature;
        setIsProcessing(true);
        try {
          const parsed = parsePaymentScreenshot(sharedText);
          setScannedData({
            amount: parsed?.amount ?? null,
            merchantName: parsed?.merchantName ?? null,
            date: parsed?.date ?? null,
            upiRef: parsed?.upiRef ?? null,
            appSource: parsed?.appSource ?? 'Shared Message',
            imageUri: null,
            type: parsed?.type ?? 'UNKNOWN',
            // Preserve source text in notes for reference
            notes: [parsed?.notes, sharedText.slice(0, 2000)].filter(Boolean).join('\n\n'),
          });

          await safeNavigateWithRetry(() => router.replace(routes.transaction.add({ source: 'OCR_PARSER' })));

          setTimeout(() => {
            resetShareIntent();
          }, 1500);
        } catch (shareError) {
          handledIntentRef.current = null;
          logger.error('Unable to parse shared payment text:', shareError);
        } finally {
          setIsProcessing(false);
        }
      } else if (error) {
        logger.error('Share Intent Error:', error);
      }
    };

    handleShare();
  }, [
    hasShareIntent,
    shareIntent,
    error,
    router,
    resetShareIntent,
    navigationState?.key,
    isHydrated,
    userToken,
    setScannedData,
    navigationRef,
  ]);

  return { isProcessing };
};
