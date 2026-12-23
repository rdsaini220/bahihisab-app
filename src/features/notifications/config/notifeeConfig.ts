import { AndroidImportance, AndroidVisibility } from '@notifee/react-native';

export const NOTIFEE_CHANNELS = {
  DEFAULT: {
    id: 'bahihisab_default',
    name: 'Default Notifications',
    description: 'Notifications for transactions, groups, and settlements.',
    importance: AndroidImportance.HIGH,
    visibility: AndroidVisibility.PUBLIC,
    vibration: true,
    sound: 'default',
  },
} as const;

export const NOTIFICATION_TYPES = {
  TRANSACTION_ADDED: 'TRANSACTION_ADDED',
  TRANSACTION_UPDATED: 'TRANSACTION_UPDATED',
  TRANSACTION_DELETED: 'TRANSACTION_DELETED',
  SETTLEMENT: 'SETTLEMENT',
  GENERAL: 'GENERAL',
} as const;

export type NotificationType = keyof typeof NOTIFICATION_TYPES;
