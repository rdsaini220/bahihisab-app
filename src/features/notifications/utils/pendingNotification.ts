import AsyncStorage from '@react-native-async-storage/async-storage';
import { NotificationData } from './notificationTarget';

const KEY = 'bahihisab:pending-notification-open';

export async function savePendingNotification(data: NotificationData) {
  await AsyncStorage.setItem(KEY, JSON.stringify(data));
}

export async function consumePendingNotification(): Promise<NotificationData | undefined> {
  const value = await AsyncStorage.getItem(KEY);
  if (!value) return undefined;
  await AsyncStorage.removeItem(KEY);
  try {
    const parsed: unknown = JSON.parse(value);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as NotificationData;
    }
  } catch {
    // A malformed saved payload must not prevent the app from opening.
  }
  return undefined;
}
