import { ExpoConfig, ConfigContext } from 'expo/config';
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';

const requireConfig = createRequire(__filename);
const { FONT_DEFINITIONS, FONT_FAMILY } = requireConfig('./src/core/theme/fonts.ts') as typeof import('./src/core/theme/fonts');
const { resolveAppVariant, getAppFlavor } = requireConfig('./config/app-flavors.ts');

export default ({ config }: ConfigContext): ExpoConfig => {
  const appVariant = resolveAppVariant(process.env.APP_VARIANT);
  const flavor = getAppFlavor(appVariant);

  // Safe Version Code / Build Number Logic
  const rawBuildNumber = process.env.BUILD_NUMBER || '1';
  const parsedBuildNumber = parseInt(rawBuildNumber, 10);
  const safeBuildNumber = isNaN(parsedBuildNumber) || parsedBuildNumber <= 0 ? 1 : parsedBuildNumber;

  // Firebase Config Files Check
  const googleServicesAndroid = path.resolve(__dirname, 'google-services.json');
  const googleServicesIos = path.resolve(__dirname, 'GoogleService-Info.plist');

  const androidGoogleServicesFile = fs.existsSync(googleServicesAndroid)
    ? './google-services.json'
    : undefined;
  const iosGoogleServicesFile = fs.existsSync(googleServicesIos)
    ? './GoogleService-Info.plist'
    : undefined;

  if (!androidGoogleServicesFile && process.env.EAS_BUILD !== 'true') {
    console.warn(
      '\n[Firebase] Missing google-services.json — Android Firebase will not work until the file is present.\n'
    );
  }
  if (!iosGoogleServicesFile && process.env.EAS_BUILD !== 'true') {
    console.warn(
      '\n[Firebase] Missing GoogleService-Info.plist — iOS Firebase will not work until the file is present.\n'
    );
  }

  const apiUrl = process.env.EXPO_PUBLIC_API_URL ?? flavor.defaultApiUrl;
  const easProjectId = (process.env.EAS_PROJECT_ID || '').trim();

  const { googleServicesFile: _androidGs, ...androidRest } = config.android ?? {};
  const { googleServicesFile: _iosGs, ...iosRest } = config.ios ?? {};

  return {
    ...config,
    name: flavor.name,
    slug: 'bahihisab',
    version: '1.0.0',
    orientation: 'portrait',
    icon: flavor.appIcon,
    scheme: flavor.scheme,
    userInterfaceStyle: 'automatic',
    runtimeVersion: {
      policy: 'appVersion'
    },
    ...(easProjectId
      ? {
          updates: {
            url: `https://u.expo.dev/${easProjectId}`,
            enabled: true,
            checkAutomatically: 'ON_LOAD' as const,
            fallbackToCacheTimeout: 0,
          },
        }
      : {
          updates: {
            enabled: false,
          },
        }),
    experiments: {
      tsconfigPaths: true
    },
    ios: {
      ...iosRest,
      supportsTablet: true,
      buildNumber: String(safeBuildNumber), // <--- Play Store / App Store required
      infoPlist: {
        NSContactsUsageDescription: 'BahiHisab needs access to your contacts only when you choose to invite shop staff by phone number.',
        NSPhotoLibraryUsageDescription: 'BahiHisab needs access to your photo library to attach supplier bills, waste proof photos, product images, and your shop logo.',
        NSCameraUsageDescription: 'BahiHisab needs access to your camera to scan product barcodes, Smart Invoice QRs, and supplier purchase bills.'
      },
      bundleIdentifier: flavor.bundleIdentifier,
      ...(iosGoogleServicesFile ? { googleServicesFile: iosGoogleServicesFile } : {}),
    },
    android: {
      ...androidRest,
      versionCode: safeBuildNumber, // <--- Play Store required
      adaptiveIcon: {
        backgroundColor: '#ffffff',
        foregroundImage: flavor.adaptiveIconForeground,
        backgroundImage: './src/assets/app-icons/base/android-icon-background.png',
        monochromeImage: './src/assets/app-icons/base/android-icon-monochrome.png'
      },
      permissions: [
        'INTERNET',
        'ACCESS_NETWORK_STATE',
        'CAMERA'
      ],
      blockedPermissions: [
        'READ_MEDIA_VIDEO',
        'READ_MEDIA_IMAGES'
      ],
      package: flavor.bundleIdentifier,
      softwareKeyboardLayoutMode: 'resize',
      ...(androidGoogleServicesFile ? { googleServicesFile: androidGoogleServicesFile } : {}),
    },
    web: {
      output: 'static',
      favicon: './src/assets/app-icons/base/favicon.png'
    },
    plugins: [
      'expo-router',
      [
        'expo-splash-screen',
        {
          image: './src/assets/app-icons/base/splash-icon.png',
          imageWidth: 200,
          resizeMode: 'contain',
          backgroundColor: '#ffffff'
        }
      ],
      [
        'expo-notifications',
        {
          icon: './src/assets/app-icons/base/notification-icon.png',
          color: '#00AF66'
        }
      ],
      'expo-secure-store',
      [
        'expo-font',
        {
          android: {
            fonts: [{ fontFamily: FONT_FAMILY, fontDefinitions: FONT_DEFINITIONS }],
          },
          ios: {
            fonts: Array.from(new Set(FONT_DEFINITIONS.map(({ path: fontPath }) => fontPath))),
          },
        },
      ],
      [
        'expo-image-picker',
        {
          photosPermission: 'BahiHisab needs access to your photo library to attach supplier bills, waste proof photos, product images, and your shop logo.',
          cameraPermission: 'BahiHisab needs access to your camera to scan product barcodes, Smart Invoice QRs, and supplier purchase bills.',
          microphonePermission: false,
          videosPermission: false
        }
      ],
      '@react-native-firebase/app',
      '@react-native-firebase/messaging',
      '@react-native-firebase/crashlytics',
      [
        'expo-build-properties',
        {
          android: {
            enableMinifyInReleaseBuilds: true,
            enableShrinkResourcesInReleaseBuilds: true,
            extraProguardRules: `
          # Proguard & R8 Rules for BahiHisab Release Builds

          # React Native & Hermes
          -keep class com.facebook.react.** { *; }
          -keep class com.facebook.hermes.** { *; }
          -keep class com.facebook.jni.** { *; }
          -keepattributes *Annotation*
          -keepclassmembers class * {
              @com.facebook.react.uimanager.annotations.ReactProp <methods>;
              @com.facebook.react.uimanager.annotations.ReactPropGroup <methods>;
          }

          # TurboModules & Reanimated
          -keep class com.swmansion.reanimated.** { *; }
          -keep class com.facebook.react.turbomodule.** { *; }

          # React Native Screens & Gesture Handler
          -keep class com.swmansion.rnscreens.** { *; }
          -keep class com.swmansion.gesturehandler.** { *; }

          # Shopify FlashList
          -keep class com.shopify.reactnative.flash_list.** { *; }

          # Nitro Modules
          -keep class com.margelo.nitro.** { *; }

          # MMKV
          -keep class com.tencent.mmkv.** { *; }

          # Firebase & Crashlytics
          -keepattributes SourceFile,LineNumberTable
          -keep public class * extends java.lang.Exception
          -keep class com.google.firebase.** { *; }
          -dontwarn com.google.firebase.**

          # Sentry
          -keep class io.sentry.** { *; }

          # Notifee
          -keep class app.notifee.** { *; }

          # Google ML Kit (Receipt OCR)
          -keep class com.google.mlkit.** { *; }
          -keep class com.google.android.gms.** { *; }

          # Keyboard Controller
          -keep class com.reactnativekeyboardcontroller.** { *; }

          # Local Native Modules (BahiHisabDownloads)
          -keep class com.bahihisab.**.BahiHisabDownloads* { *; }
          -keepclassmembers class * extends com.facebook.react.bridge.ReactContextBaseJavaModule {
              @com.facebook.react.bridge.ReactMethod <methods>;
          }
          `
          },
          ios: {
            deploymentTarget: '15.5',
            useFrameworks: 'static'
          }
        }
      ],
      [
        '@sentry/react-native/expo',
        {
          organization: process.env.SENTRY_ORG || 'bahipen',
          project: process.env.SENTRY_PROJECT || 'bahihisab-app',
          disableAutoUpload: appVariant === 'development',
          environment: flavor.sentryEnv
        }
      ],
      './plugins/withNotifee',
      './plugins/withGradleProperties',
      './plugins/withImagePickerCropFix',
      [
        'expo-share-intent',
        {
          iosActivationRules: {
            NSExtensionActivationSupportsImageWithMaxCount: 1,
            NSExtensionActivationSupportsText: true,
            NSExtensionActivationSupportsWebURLWithMaxCount: 0,
          },
          disableAndroid: true,
        }
      ],
      './plugins/withShareReceiver',
      './plugins/withDownloadsSave',
      './plugins/with-network-security-config',
      './plugins/withHardwareFeatures',
      './plugins/withAppShortcuts'
    ],
    extra: {
      ...config.extra,
      appVariant,
      apiUrl,
      updateChannel: flavor.channel,
      enableAnalytics: flavor.enableAnalytics,
      enableCrashlytics: flavor.enableCrashlytics,
      ...(easProjectId ? { eas: { projectId: easProjectId } } : {}),
    }
  };
};
