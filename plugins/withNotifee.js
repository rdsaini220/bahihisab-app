const { withProjectBuildGradle, withDangerousMod } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

function withNotifee(config) {
  config = withProjectBuildGradle(config, (config) => {
    if (config.modResults.language === 'groovy') {
      config.modResults.contents = addNotifeeMavenRepo(config.modResults.contents);
    }
    return config;
  });

  return withDangerousMod(config, [
    'android',
    async (config) => {
      const projectRoot = config.modRequest.projectRoot;
      const avatarSrc = path.join(
        projectRoot,
        'src/assets/app-icons/base/notification-avatar.png'
      );
      if (fs.existsSync(avatarSrc)) {
        const resDir = path.join(
          config.modRequest.platformProjectRoot,
          'app/src/main/res'
        );
        const drawableDirs = [
          'drawable',
          'drawable-mdpi',
          'drawable-hdpi',
          'drawable-xhdpi',
          'drawable-xxhdpi',
          'drawable-xxxhdpi',
        ];
        for (const dir of drawableDirs) {
          const targetDir = path.join(resDir, dir);
          if (!fs.existsSync(targetDir)) {
            fs.mkdirSync(targetDir, { recursive: true });
          }
          fs.copyFileSync(
            avatarSrc,
            path.join(targetDir, 'notification_avatar.png')
          );
        }
      }
      return config;
    },
  ]);
}

function addNotifeeMavenRepo(buildGradle) {
  if (buildGradle.includes('@notifee/react-native/android/libs')) {
    return buildGradle;
  }

  const notifeeRepo = `
    maven { url "$rootDir/../node_modules/@notifee/react-native/android/libs" }`;

  return buildGradle.replace(
    /allprojects\s*\{\s*repositories\s*\{/,
    `allprojects { repositories {${notifeeRepo}`
  );
}

module.exports = withNotifee;

