import notifee, { AndroidStyle, EventType } from '@notifee/react-native';
import { NOTIFEE_CHANNELS } from '../config/notifeeConfig';
import { logger } from '@/core/lib/logger';
import { colors } from '@/core/theme/colors';
import {
  getNotificationTarget,
  normalizeNotificationData,
  NotificationData,
} from '../utils/notificationTarget';
import { savePendingNotification } from '../utils/pendingNotification';

// Register background event handler (required by Notifee)
try {
  notifee.onBackgroundEvent(async ({ type, detail }) => {
    if ((type === EventType.PRESS || type === EventType.ACTION_PRESS) && detail.notification) {
      await savePendingNotification(detail.notification.data || {});
    }
  });
} catch (error) {
  logger.warn('[Notifee] Background event registration failed:', error);
}

class NotifeeService {
  private isInitialized = false;

  async init() {
    if (this.isInitialized) return;

    try {
      // Create default notification channel (required for Android)
      await notifee.createChannel({
        id: NOTIFEE_CHANNELS.DEFAULT.id,
        name: NOTIFEE_CHANNELS.DEFAULT.name,
        description: NOTIFEE_CHANNELS.DEFAULT.description,
        importance: NOTIFEE_CHANNELS.DEFAULT.importance,
        visibility: NOTIFEE_CHANNELS.DEFAULT.visibility,
        vibration: NOTIFEE_CHANNELS.DEFAULT.vibration,
        sound: NOTIFEE_CHANNELS.DEFAULT.sound,
      });

      this.isInitialized = true;
      logger.info('[Notifee] Initialized default channel successfully');
    } catch (error) {
      logger.warn('[Notifee] Initialization failed:', error);
    }
  }

  async displayLocalNotification(payload: {
    id?: string;
    title?: string;
    body?: string;
    data?: NotificationData;
  }) {
    await this.init();

    const { id, title = 'BahiHisab', body = '' } = payload;
    const data = normalizeNotificationData(payload.data);
    const target = getNotificationTarget(data);
    const type = String(data.notification_type || data.type || '');
    const category =
      type.startsWith('GROUP_') || type.startsWith('MEMBER_')
        ? 'Groups'
        : type.startsWith('SETTLEMENT')
          ? 'Settlements'
          : type.startsWith('TRANSACTION_')
            ? 'Transactions'
            : 'Activity';

    try {
      await notifee.displayNotification({
        id,
        title,
        body,
        data: Object.fromEntries(
          Object.entries(data)
            .filter(([, value]) => value !== null && value !== undefined)
            .map(([key, value]) => [
              key,
              typeof value === 'object' ? JSON.stringify(value) : String(value),
            ])
        ),
        android: {
          channelId: NOTIFEE_CHANNELS.DEFAULT.id,
          color: colors.primary,
          smallIcon: 'notification_icon',
          largeIcon: 'notification_avatar',
          circularLargeIcon: true,
          style: { type: AndroidStyle.BIGTEXT, text: body },
          timestamp: Date.now(),
          showTimestamp: true,
          autoCancel: true,
          pressAction: {
            id: 'default',
            launchActivity: 'default',
          },
          actions: [
            {
              title: target.label,
              pressAction: { id: target.action, launchActivity: 'default' },
            },
          ],
          importance: NOTIFEE_CHANNELS.DEFAULT.importance,
        },
        ios: {
          foregroundPresentationOptions: {
            badge: true,
            sound: true,
            banner: true,
          },
        },
      });
    } catch (error) {
      logger.error('[Notifee] Display notification error:', error);
    }
  }

  // Cancel notification by ID
  async cancelNotification(notificationId: string) {
    await notifee.cancelNotification(notificationId);
  }

  // Cancel all notifications
  async cancelAllNotifications() {
    await notifee.cancelAllNotifications();
  }
}

export const notifeeService = new NotifeeService();
