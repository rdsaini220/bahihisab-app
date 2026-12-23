import React, { useCallback, useEffect, useRef } from 'react';
import {
  getMessaging,
  setBackgroundMessageHandler,
  onTokenRefresh,
} from '@react-native-firebase/messaging';
import { useAuthStore } from '@/core/store/auth.store';
import { queryClient } from '@/core/config/queryClient';
import { processGlobalCacheInvalidation } from '@/core/utils/cacheInvalidator';
import { notificationService } from '@/core/services/notification.service';
import { useUpdateFCMToken } from '@/core/hooks/useFCMToken';
import { notifeeService } from '@/features/notifications/services/notifeeService';
import { logger } from '@/core/lib/logger';

const messagingInstance = getMessaging();

// ======================================================
// 🔥 GOLDEN RULE: Background handler must be OUTSIDE any
// component — registered at module load time.
// ======================================================
try {
  setBackgroundMessageHandler(messagingInstance, async (remoteMessage) => {
    logger.info('[FCM] Background message received:', remoteMessage);
    const data = remoteMessage.data;
    if (data) {
      processGlobalCacheInvalidation(queryClient, data);
    }
    // FCM notification payloads are displayed by Android/iOS. Only render data-only
    // messages here, so background delivery does not create duplicate notifications.
    if (!remoteMessage.notification && data) {
      const title = typeof data.title === 'string' ? data.title : 'BahiHisab';
      const body =
        typeof data.body === 'string'
          ? data.body
          : typeof data.message === 'string'
            ? data.message
            : '';
      if (body || data.title) {
        await notifeeService.displayLocalNotification({
          id: remoteMessage.messageId,
          title,
          body,
          data,
        });
      }
    }
  });
} catch (error) {
  logger.warn('[FCM] Background handler registration failed:', error);
}

interface NotificationProviderProps {
  children: React.ReactNode;
}

export const NotificationProvider: React.FC<NotificationProviderProps> = ({ children }) => {
  const { userToken, isHydrated } = useAuthStore();
  const { mutateAsync: sendFCMToken } = useUpdateFCMToken();

  // Stable ref for the mutation function so it never triggers effects
  const sendFCMTokenRef = useRef(sendFCMToken);
  useEffect(() => {
    sendFCMTokenRef.current = sendFCMToken;
  }, [sendFCMToken]);

  // Keep track of the last (userToken + fcmToken) pair successfully synced to avoid duplicate calls
  const lastSyncedKeyRef = useRef<string | null>(null);
  const isSyncingRef = useRef(false);

  // Sync token helper
  const syncTokenToBackend = useCallback(async (fcmToken: string, authToken: string | null) => {
    if (!fcmToken || !authToken) return;
    const syncKey = `${authToken}:${fcmToken}`;
    if (lastSyncedKeyRef.current === syncKey || isSyncingRef.current) return;

    try {
      isSyncingRef.current = true;
      await sendFCMTokenRef.current({ fcm_token: fcmToken });
      lastSyncedKeyRef.current = syncKey;
      logger.info('[FCM] Token sent to backend successfully');
    } catch (err) {
      logger.warn('[FCM] Token send failed:', err);
    } finally {
      isSyncingRef.current = false;
    }
  }, []);

  // When user logs out, reset the sync key
  useEffect(() => {
    if (!userToken) {
      lastSyncedKeyRef.current = null;
    }
  }, [userToken]);

  useEffect(() => {
    let cancelled = false;
    let unsubscribeForeground: (() => void) | undefined;
    let unsubscribeTokenRefresh: (() => void) | undefined;

    const setupNotifications = async () => {
      try {
        await notifeeService.init();
        // 1. Request Permission
        const hasPermission = await notificationService.requestUserPermission();

        if (hasPermission) {
          // 2. Get FCM token
          const token = await notificationService.getFCMToken();

          // 3. Send token to backend if logged in
          if (token && userToken) {
            await syncTokenToBackend(token, userToken);
          }

          // 4. Token refresh listener
          unsubscribeTokenRefresh = onTokenRefresh(messagingInstance, async (newToken) => {
            logger.info('[FCM] Token refreshed, updating backend...');
            const currentAuthToken = useAuthStore.getState().userToken;
            if (currentAuthToken) {
              await syncTokenToBackend(newToken, currentAuthToken);
            }
          });
        }

        // 6. Foreground message listener — Intercept & show beautiful Notifee notification!
        unsubscribeForeground = notificationService.listenToForegroundMessages((message) => {
          logger.info('[FCM] Foreground message received:', message);
          const data = message.data;
          const notification = message.notification;

          // Display the local notification using Notifee Service
          void notifeeService.displayLocalNotification({
            id: message.messageId,
            title:
              notification?.title || (typeof data?.title === 'string' ? data.title : 'BahiHisab'),
            body:
              notification?.body ||
              (typeof data?.body === 'string'
                ? data.body
                : typeof data?.message === 'string'
                  ? data.message
                  : ''),
            data,
          });

          if (data) {
            processGlobalCacheInvalidation(queryClient, data);
          }
        });
      } catch (err) {
        logger.warn('[FCM] Setup failed:', err);
      }
      if (cancelled) {
        unsubscribeForeground?.();
        unsubscribeTokenRefresh?.();
      }
    };

    if (isHydrated) {
      setupNotifications();
    }

    return () => {
      cancelled = true;
      unsubscribeForeground?.();
      unsubscribeTokenRefresh?.();
    };
  }, [userToken, isHydrated, syncTokenToBackend]);

  return <>{children}</>;
};
