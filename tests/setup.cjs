'use strict';

const Module = require('node:module');
const path = require('node:path');

globalThis.__DEV__ = false;

const projectRoot = path.resolve(__dirname, '..');
const compiledSrcRoot = path.join(projectRoot, '.tmp-test', 'src');

const memoryStore = new Map();

const stubModules = {
  'react-native': {
    Alert: { alert: () => {} },
    PermissionsAndroid: {
      PERMISSIONS: { POST_NOTIFICATIONS: 'android.permission.POST_NOTIFICATIONS' },
      RESULTS: { GRANTED: 'granted' },
      request: async () => 'granted',
    },
    Platform: { OS: 'ios', Version: '18.0', select: (obj) => obj.ios ?? obj.default },
    Dimensions: { get: () => ({ width: 390, height: 844, scale: 3, fontScale: 1 }) },
  },
  '@expo/vector-icons': {
    Ionicons: { glyphMap: {} },
    MaterialCommunityIcons: { glyphMap: {} },
  },
  'react-native-mmkv': {
    createMMKV: () => ({
      set: (k, v) => memoryStore.set(k, v),
      getString: (k) => {
        const v = memoryStore.get(k);
        return typeof v === 'string' ? v : undefined;
      },
      getNumber: (k) => {
        const v = memoryStore.get(k);
        return typeof v === 'number' ? v : undefined;
      },
      getBoolean: (k) => {
        const v = memoryStore.get(k);
        return typeof v === 'boolean' ? v : undefined;
      },
      contains: (k) => memoryStore.has(k),
      remove: (k) => memoryStore.delete(k),
      clearAll: () => memoryStore.clear(),
      getAllKeys: () => Array.from(memoryStore.keys()),
    }),
  },
  '@react-native-async-storage/async-storage': {
    __esModule: true,
    default: {
      getItem: async (k) => (memoryStore.has(k) ? String(memoryStore.get(k)) : null),
      setItem: async (k, v) => {
        memoryStore.set(k, v);
      },
      removeItem: async (k) => {
        memoryStore.delete(k);
      },
      clear: async () => memoryStore.clear(),
    },
  },
  'expo': { isRunningInExpoGo: () => false },
  'expo-modules-core': {},
  'expo-linking': { createURL: (p) => p, parse: () => ({}) },
  'expo-file-system': { File: class {} },
  'expo-file-system/legacy': {},
  'expo-secure-store': {
    getItemAsync: async () => null,
    setItemAsync: async () => {},
    deleteItemAsync: async () => {},
  },
  'expo-contacts': {
    getPermissionsAsync: async () => ({ status: 'denied' }),
    requestPermissionsAsync: async () => ({ status: 'denied' }),
    getContactsAsync: async () => ({ data: [] }),
  },
  'expo-notifications': {
    setNotificationHandler: () => {},
    getPermissionsAsync: async () => ({ status: 'denied' }),
  },
  '@notifee/react-native': {
    default: { createChannel: async () => 'default', displayNotification: async () => {} },
    AndroidImportance: { HIGH: 4 },
  },
  '@react-native-firebase/messaging': {
    getMessaging: () => ({}),
    requestPermission: async () => 1,
    getToken: async () => null,
    registerDeviceForRemoteMessages: async () => {},
    isDeviceRegisteredForRemoteMessages: () => true,
    getInitialNotification: async () => null,
    onNotificationOpenedApp: () => () => {},
    onMessage: () => () => {},
    AuthorizationStatus: { AUTHORIZED: 1, PROVISIONAL: 2, DENIED: 0 },
  },
  '@react-native-firebase/analytics': {
    default: () => ({ logEvent: async () => {} }),
  },
  '@react-native-firebase/crashlytics': {
    default: () => ({ recordError: () => {}, log: () => {} }),
  },
  '@react-native-community/netinfo': {
    default: { addEventListener: () => () => {} },
    addEventListener: () => () => {},
  },
  '@sentry/react-native': {
    init: () => {},
    wrap: (c) => c,
    reactNavigationIntegration: () => ({}),
    addBreadcrumb: () => {},
    captureException: () => {},
    captureMessage: () => {},
    setUser: () => {},
  },
  'expo-application': {
    nativeApplicationVersion: '2.2.4',
    nativeBuildVersion: '1',
    getAndroidId: () => 'test-android-id',
  },
  'expo-device': {
    isDevice: false,
    osVersion: '18.0',
    modelName: 'TestRunner',
    deviceName: 'TestRunner',
  },
  'expo-constants': { default: { expoConfig: { version: '2.2.4' } } },
  'expo-router': {
    useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {}, setParams: () => {} }),
    useFocusEffect: () => {},
  },
  'react-native-safe-area-context': {
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
    SafeAreaProvider: () => null,
  },
  'expo-linear-gradient': { LinearGradient: () => null },
  'react-native-reanimated': { default: {} },
  'react-native-toast-message': { default: { show: () => {}, hide: () => {} } },
};

// Expose stubs globally so ESM virtual wrappers can return them
globalThis.__BAHIHISAB_TEST_STUBS__ = stubModules;

// Intercept both CJS require() and ESM import()
if (typeof Module.registerHooks === 'function') {
  Module.registerHooks({
    resolve(specifier, context, nextResolve) {
      if (Object.prototype.hasOwnProperty.call(stubModules, specifier)) {
        return { url: `bahihisab-stub://${encodeURIComponent(specifier)}`, shortCircuit: true };
      }
      if (specifier.startsWith('react-native/')) {
        return { url: `bahihisab-stub://${encodeURIComponent('react-native')}`, shortCircuit: true };
      }
      if (specifier.startsWith('@/')) {
        const mapped = path.join(compiledSrcRoot, specifier.slice(2));
        return nextResolve(mapped, context);
      }
      return nextResolve(specifier, context);
    },
    load(url, context, nextLoad) {
      if (url.startsWith('bahihisab-stub://')) {
        const key = decodeURIComponent(url.slice('bahihisab-stub://'.length));
        return {
          format: 'commonjs',
          source: `module.exports = globalThis.__BAHIHISAB_TEST_STUBS__[${JSON.stringify(key)}];`,
          shortCircuit: true,
        };
      }
      return nextLoad(url, context);
    },
  });
}

const originalLoad = Module._load;
Module._load = function patchedLoad(request, parent, isMain) {
  if (Object.prototype.hasOwnProperty.call(stubModules, request)) {
    return stubModules[request];
  }
  if (request.startsWith('react-native/')) {
    return stubModules['react-native'];
  }
  if (request.startsWith('@/')) {
    const mapped = path.join(compiledSrcRoot, request.slice(2));
    return originalLoad.call(this, mapped, parent, isMain);
  }
  return originalLoad.call(this, request, parent, isMain);
};
