import {
  getMessaging,
  requestPermission,
  getToken,
  registerDeviceForRemoteMessages,
  isDeviceRegisteredForRemoteMessages,
  getInitialNotification,
  onNotificationOpenedApp,
  onMessage,
  AuthorizationStatus,
  FirebaseMessagingTypes,
} from '@react-native-firebase/messaging';
import { PermissionsAndroid, Platform } from 'react-native';
import { logger } from '@/core/lib/logger';
import { NotificationData } from '@/features/notifications/utils/notificationTarget';

const messagingInstance = getMessaging();

class NotificationService {
  async requestUserPermission(): Promise<boolean> {
    // Android 13+ runtime permission check
    if (Platform.OS === 'android' && Platform.Version >= 33) {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
      );
      if (granted !== PermissionsAndroid.RESULTS.GRANTED) return false;
    }

    const authStatus = await requestPermission(messagingInstance);
    return (
      authStatus === AuthorizationStatus.AUTHORIZED ||
      authStatus === AuthorizationStatus.PROVISIONAL
    );
  }

  async getFCMToken(): Promise<string | null> {
    try {
      if (Platform.OS === 'ios' && !isDeviceRegisteredForRemoteMessages(messagingInstance)) {
        await registerDeviceForRemoteMessages(messagingInstance);
      }
      const token = await getToken(messagingInstance);
      return token;
    } catch {
      return null;
    }
  }

  // Deep Linking Support: Jab app notification se khule
  setupNotificationHandlers(onOpen: (data?: NotificationData) => void) {
    let active = true;
    const unsubscribe = onNotificationOpenedApp(messagingInstance, (message) => {
      if (active) onOpen(message.data);
    });
    getInitialNotification(messagingInstance)
      .then((message) => {
        if (active && message) onOpen(message.data);
      })
      .catch((error: unknown) => {
        logger.warn('[FCM] Unable to read initial notification:', error);
      });
    return () => {
      active = false;
      unsubscribe();
    };
  }

  listenToForegroundMessages(callback: (message: FirebaseMessagingTypes.RemoteMessage) => void) {
    return onMessage(messagingInstance, async (remoteMessage) => {
      callback(remoteMessage);
    });
  }
}

export const notificationService = new NotificationService();
