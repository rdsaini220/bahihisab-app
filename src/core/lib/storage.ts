import { createMMKV, type MMKV } from 'react-native-mmkv';
import { logger } from '@/core/lib/logger';

let hasWarned = false;

const warnMock = () => {
  if (__DEV__ && !hasWarned) {
    logger.warn("⚠️ Using Mock MMKV. Data will not be persisted. This is expected if running in Expo Go or if native modules are not linked yet.");
    hasWarned = true;
  }
};

export interface AppStorage {
  set: (key: string, value: string | number | boolean) => void;
  getString: (key: string) => string | undefined;
  getNumber: (key: string) => number | undefined;
  getBoolean: (key: string) => boolean | undefined;
  contains: (key: string) => boolean;
  remove: (key: string) => boolean | void;
  delete: (key: string) => boolean | void;
  clearAll: () => void;
  getAllKeys: () => string[];
}

export const mockStorage: AppStorage = {
  set: (_key: string, _value: string | number | boolean) => { warnMock(); },
  getString: (_key: string) => { warnMock(); return undefined; },
  getNumber: (_key: string) => { warnMock(); return undefined; },
  getBoolean: (_key: string) => { warnMock(); return undefined; },
  contains: (_key: string) => { warnMock(); return false; },
  remove: (_key: string) => { warnMock(); return false; },
  delete: (_key: string) => { warnMock(); return false; },
  clearAll: () => { warnMock(); },
  getAllKeys: () => { warnMock(); return []; },
};

let rawMmkvInstance: MMKV | undefined = undefined;

try {
  rawMmkvInstance = createMMKV();
} catch (e) {
  if (__DEV__) {
    logger.warn('MMKV native module not found, falling back to mock storage.', e);
  }
}

export const storage: AppStorage = rawMmkvInstance
  ? {
      set: (key, value) => rawMmkvInstance!.set(key, value),
      getString: (key) => rawMmkvInstance!.getString(key),
      getNumber: (key) => rawMmkvInstance!.getNumber(key),
      getBoolean: (key) => rawMmkvInstance!.getBoolean(key),
      contains: (key) => rawMmkvInstance!.contains(key),
      remove: (key) => rawMmkvInstance!.remove(key),
      delete: (key) => rawMmkvInstance!.remove(key),
      clearAll: () => rawMmkvInstance!.clearAll(),
      getAllKeys: () => rawMmkvInstance!.getAllKeys(),
    }
  : mockStorage;

export const storageService = {
  set: (key: string, value: string) => {
    try {
      storage.set(key, value);
    } catch (e) {
      if (__DEV__) logger.warn(`Error setting key ${key} in storage:`, e);
    }
  },
  get: (key: string) => {
    try {
      return storage.getString(key);
    } catch (e) {
      if (__DEV__) logger.warn(`Error getting key ${key} from storage:`, e);
      return undefined;
    }
  },
  delete: (key: string) => {
    try {
      storage.delete(key);
    } catch (e) {
      if (__DEV__) logger.warn(`Error deleting key ${key} from storage:`, e);
    }
  },
  clear: () => {
    try {
      storage.clearAll();
    } catch (e) {
      if (__DEV__) logger.warn('Error clearing storage:', e);
    }
  },
  setObject: <T>(key: string, value: T) => {
    try {
      storage.set(key, JSON.stringify(value));
    } catch (e) {
      if (__DEV__) logger.warn(`Error setting object for key ${key}:`, e);
    }
  },
  getObject: <T>(key: string): T | null => {
    try {
      const value = storage.getString(key);
      return value ? JSON.parse(value) : null;
    } catch (e) {
      if (__DEV__) logger.warn(`Error getting object for key ${key}:`, e);
      return null;
    }
  }
};
