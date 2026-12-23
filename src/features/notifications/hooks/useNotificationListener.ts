import { useEffect, useCallback, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { useRouter, useRootNavigationState, useSegments } from 'expo-router';
import notifee, { EventType } from '@notifee/react-native';
import { logger } from '@/core/lib/logger';
import { useAuthStore } from '@/core/store/auth.store';
import { notificationService } from '@/core/services/notification.service';
import { getNotificationTarget, NotificationData } from '../utils/notificationTarget';
import { consumePendingNotification } from '../utils/pendingNotification';

export const useNotificationListener = () => {
  const router = useRouter();
  const navigation = useRootNavigationState();
  const segments = useSegments();
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const userToken = useAuthStore((state) => state.userToken);
  const [pending, setPending] = useState<NotificationData>();
  const lastOpen = useRef({ key: '', time: 0 });
  const isProtected = segments[0] === '(protected)';

  const handleOpen = useCallback((data?: NotificationData) => {
    setPending(data || {});
  }, []);

  useEffect(() => {
    // Wait for auth hydration and the protected navigator before opening details.
    if (!pending || !navigation?.key || !isHydrated || !userToken || !isProtected) return;
    const target = getNotificationTarget(pending);
    const key = JSON.stringify(target.route);
    if (lastOpen.current.key !== key || Date.now() - lastOpen.current.time > 2000) {
      lastOpen.current = { key, time: Date.now() };
      router.push(target.route);
    }
    setPending(undefined);
  }, [pending, navigation?.key, isHydrated, userToken, isProtected, router]);

  useEffect(() => {
    let active = true;
    const drainPending = async () => {
      try {
        const data = await consumePendingNotification();
        if (active && data) handleOpen(data);
      } catch (error) {
        logger.warn('[Notifications] Unable to restore notification tap:', error);
      }
    };
    const unsubscribeForeground = notifee.onForegroundEvent(({ type, detail }) => {
      if ((type === EventType.PRESS || type === EventType.ACTION_PRESS) && detail.notification) {
        handleOpen(detail.notification.data);
      }
    });
    const unsubscribeRemote = notificationService.setupNotificationHandlers(handleOpen);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void drainPending();
    });
    void drainPending();
    if (Platform.OS === 'android') {
      notifee
        .getInitialNotification()
        .then((initial) => {
          if (active && initial) handleOpen(initial.notification.data);
        })
        .catch((error: unknown) => {
          logger.warn('[Notifications] Unable to read initial notification:', error);
        });
    }
    return () => {
      active = false;
      unsubscribeForeground();
      unsubscribeRemote();
      subscription.remove();
    };
  }, [handleOpen]);
};
