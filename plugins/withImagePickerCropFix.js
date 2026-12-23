const { withAndroidColors, withAndroidStyles, withAndroidManifest, withDangerousMod } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

function withImagePickerCropFix(config) {
  // 1. Override colors for light mode
  config = withAndroidColors(config, (config) => {
    const colors = config.modResults.resources.color || [];
    const newColors = [
      { $: { name: 'expoCropToolbarColor' }, _: '#ffffff' },
      { $: { name: 'expoCropToolbarIconColor' }, _: '#023c69' },
      { $: { name: 'expoCropToolbarActionTextColor' }, _: '#023c69' },
      { $: { name: 'expoCropBackButtonIconColor' }, _: '#023c69' },
      { $: { name: 'expoCropBackgroundColor' }, _: '#000000' }
    ];
    
    newColors.forEach(newColor => {
      const existing = colors.findIndex(c => c.$.name === newColor.$.name);
      if (existing > -1) {
        colors[existing] = newColor;
      } else {
        colors.push(newColor);
      }
    });
    
    config.modResults.resources.color = colors;
    return config;
  });

  // 2. Override colors for dark mode by creating/updating values-night/colors.xml
  config = withDangerousMod(config, [
    'android',
    async (config) => {
      const resDir = path.join(config.modRequest.platformProjectRoot, 'app/src/main/res');
      const nightDir = path.join(resDir, 'values-night');
      if (!fs.existsSync(nightDir)) {
        fs.mkdirSync(nightDir, { recursive: true });
      }
      const nightColorsPath = path.join(nightDir, 'colors.xml');
      
      let content = '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n';
      
      if (fs.existsSync(nightColorsPath)) {
        content = fs.readFileSync(nightColorsPath, 'utf8');
      }

      const nightColors = {
        expoCropToolbarColor: '#000000',
        expoCropToolbarIconColor: '#ffffff',
        expoCropToolbarActionTextColor: '#ffffff',
        expoCropBackButtonIconColor: '#ffffff',
        expoCropBackgroundColor: '#000000'
      };

      for (const [key, value] of Object.entries(nightColors)) {
        const colorTag = `<color name="${key}">${value}</color>`;
        if (content.includes(`name="${key}"`)) {
          content = content.replace(new RegExp(`<color name="${key}">.*?</color>`), colorTag);
        } else {
          content = content.replace('</resources>', `    ${colorTag}\n</resources>`);
        }
      }
      
      if (!content.includes('</resources>')) {
        for (const [key, value] of Object.entries(nightColors)) {
          content += `    <color name="${key}">${value}</color>\n`;
        }
        content += '</resources>';
      }

      fs.writeFileSync(nightColorsPath, content);
      return config;
    }
  ]);

  // 3. Set a specific theme for the crop activity to avoid edge-to-edge overlaps
  config = withAndroidStyles(config, (config) => {
    const styles = config.modResults.resources.style || [];
    
    const cropTheme = {
      $: { name: 'Theme.App.CropActivity', parent: 'Theme.AppCompat.Light' },
      item: [
        { $: { name: 'android:fitsSystemWindows' }, _: 'true' },
        { $: { name: 'android:enforceNavigationBarContrast' }, _: 'true' }
      ]
    };
    
    const existingIndex = styles.findIndex(s => s.$.name === 'Theme.App.CropActivity');
    if (existingIndex > -1) {
      styles[existingIndex] = cropTheme;
    } else {
      styles.push(cropTheme);
    }
    
    config.modResults.resources.style = styles;
    return config;
  });

  // 4. Register the activity in AndroidManifest
  config = withAndroidManifest(config, (config) => {
    const mainApplication = config.modResults.manifest.application[0];
    const activities = mainApplication.activity || [];
    
    const activityName = 'expo.modules.imagepicker.ExpoCropImageActivity';
    const activity = activities.find(a => a.$['android:name'] === activityName);
    
    if (activity) {
      activity.$['android:theme'] = '@style/Theme.App.CropActivity';
      activity.$['tools:replace'] = activity.$['tools:replace'] 
        ? (activity.$['tools:replace'].includes('android:theme') ? activity.$['tools:replace'] : activity.$['tools:replace'] + ',android:theme')
        : 'android:theme';
    } else {
      activities.push({
        $: {
          'android:name': activityName,
          'android:theme': '@style/Theme.App.CropActivity',
          'android:exported': 'false',
          'tools:replace': 'android:theme,android:exported'
        }
      });
    }
    
    mainApplication.activity = activities;
    return config;
  });

  return config;
}

module.exports = withImagePickerCropFix;
