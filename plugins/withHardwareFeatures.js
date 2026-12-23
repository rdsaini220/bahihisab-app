const { withAndroidManifest } = require('@expo/config-plugins');

/**
 * Config plugin that marks non-essential hardware features as optional (android:required="false")
 * in AndroidManifest.xml.
 *
 * This resolves Google Play Console warnings:
 * - android.hardware.screen.portrait affects Phone, Tablet, Desktop and Android XR users
 * - android.hardware.wifi affects Phone, Tablet, Desktop and Android XR users
 * - android.hardware.camera affects devices without a built-in camera
 *
 * Expanding app availability across Tablets, Foldables, Chromebooks, Desktops, and XR devices.
 */
module.exports = function withHardwareFeatures(config) {
  return withAndroidManifest(config, (modConfig) => {
    const manifest = modConfig.modResults.manifest;

    if (!manifest['uses-feature']) {
      manifest['uses-feature'] = [];
    }

    const optionalFeatures = [
      'android.hardware.screen.portrait',
      'android.hardware.wifi',
      'android.hardware.camera',
      'android.hardware.camera.autofocus',
    ];

    optionalFeatures.forEach((featureName) => {
      const existing = manifest['uses-feature'].find(
        (f) => f.$ && f.$['android:name'] === featureName
      );
      if (existing) {
        existing.$['android:required'] = 'false';
      } else {
        manifest['uses-feature'].push({
          $: {
            'android:name': featureName,
            'android:required': 'false',
          },
        });
      }
    });

    return modConfig;
  });
};
