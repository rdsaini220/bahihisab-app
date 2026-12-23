const {
  withAndroidManifest,
  withAppDelegate,
  withDangerousMod,
  withInfoPlist,
} = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

const SHORTCUTS = [
  {
    id: 'add_transaction',
    action: 'add-transaction',
    shortLabel: 'Transaction',
    longLabel: 'Add New Transaction',
    iosSubtitle: 'Log expense, income or split',
    iosSymbol: 'plus.circle.fill',
    drawableName: 'ic_shortcut_add_transaction',
    bgColor: '#E8F7F0',
    fgColor: '#00AF66',
    iconPaths: [
      'M24,15 L24,33 M15,24 L33,24',
    ],
    strokeWidth: '2.8',
  },
  {
    id: 'scan_receipt',
    action: 'scan-receipt',
    shortLabel: 'Scan Receipt',
    longLabel: 'Scan Bill or UPI Receipt',
    iosSubtitle: 'Auto-fill from bill or UPI',
    iosSymbol: 'qrcode.viewfinder',
    drawableName: 'ic_shortcut_scan_receipt',
    bgColor: '#EAF4FE',
    fgColor: '#1A96F0',
    iconPaths: [
      'M15,20 L15,15 L20,15 M28,15 L33,15 L33,20 M33,28 L33,33 L28,33 M20,33 L15,33 L15,28 M17,24 L31,24',
    ],
    strokeWidth: '2.5',
  },
  {
    id: 'create_group',
    action: 'create-group',
    shortLabel: 'Create Group',
    longLabel: 'Create Group & Add Expense',
    iosSubtitle: 'Start a group then log transaction',
    iosSymbol: 'person.2.fill',
    drawableName: 'ic_shortcut_create_group',
    bgColor: '#FFF4E5',
    fgColor: '#FF981F',
    iconPaths: [
      'M20,21 C22.2,21 24,19.2 24,17 C24,14.8 22.2,13 20,13 C17.8,13 16,14.8 16,17 C16,19.2 17.8,21 20,21 Z M13,32 C13,27.8 16.1,25 20,25 C23.9,25 27,27.8 27,32 M28.5,14.5 C30.1,14.9 31.3,16.3 31.3,18 C31.3,19.7 30.1,21.1 28.5,21.5 M30,25.5 C32.6,26.3 34.5,28.5 34.5,32',
    ],
    strokeWidth: '2.3',
  },
  {
    id: 'ask_bahiai',
    action: 'ask-bahiai',
    shortLabel: 'Ask BahiAI',
    longLabel: 'Ask BahiAI Assistant',
    iosSubtitle: 'Insights, balances & chat',
    iosSymbol: 'sparkles',
    drawableName: 'ic_shortcut_ask_bahiai',
    bgColor: '#E8F7F0',
    fgColor: '#00AF66',
    iconPaths: [
      'M24,13 L26.5,20.5 L34,23 L26.5,25.5 L24,33 L21.5,25.5 L14,23 L21.5,20.5 Z M32,14 L32,17 M30.5,15.5 L33.5,15.5',
    ],
    strokeWidth: '2.2',
  },
];

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, "\\'");
}

function buildShortcutDrawableXml(shortcut) {
  const paths = shortcut.iconPaths
    .map(
      (d) =>
        `  <path android:pathData="${d}" android:strokeColor="${shortcut.fgColor}" android:strokeWidth="${shortcut.strokeWidth}" android:strokeLineCap="round" android:strokeLineJoin="round" android:fillColor="#00000000" />`
    )
    .join('\n');

  return `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="48dp"
    android:height="48dp"
    android:viewportWidth="48"
    android:viewportHeight="48">
  <path
      android:pathData="M24,24m-22,0a22,22 0,1 1,44 0a22,22 0,1 1,-44 0"
      android:fillColor="${shortcut.bgColor}" />
${paths}
</vector>
`;
}

function buildShortcutStringsXml() {
  const lines = SHORTCUTS.flatMap((s) => [
    `  <string name="shortcut_${s.id}_short">${escapeXml(s.shortLabel)}</string>`,
    `  <string name="shortcut_${s.id}_long">${escapeXml(s.longLabel)}</string>`,
  ]);
  return `<?xml version="1.0" encoding="utf-8"?>
<resources>
${lines.join('\n')}
</resources>
`;
}

function buildShortcutsXml(scheme, androidPackage) {
  const entries = SHORTCUTS.map((s) => {
    const targetAttrs = androidPackage
      ? `\n        android:targetPackage="${androidPackage}"\n        android:targetClass="${androidPackage}.ShortcutReceiverActivity"`
      : '';
    return `  <shortcut
      android:shortcutId="${s.id}"
      android:enabled="true"
      android:icon="@drawable/${s.drawableName}"
      android:shortcutShortLabel="@string/shortcut_${s.id}_short"
      android:shortcutLongLabel="@string/shortcut_${s.id}_long">
    <intent
        android:action="android.intent.action.VIEW"
        android:data="${scheme}://shortcut/${s.action}"${targetAttrs} />
  </shortcut>`;
  });

  return `<?xml version="1.0" encoding="utf-8"?>
<shortcuts xmlns:android="http://schemas.android.com/apk/res/android">
${entries.join('\n')}
</shortcuts>
`;
}

function getShortcutReceiverActivitySource(packageName, scheme) {
  return `package ${packageName}

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle

/**
 * Translucent trampoline Activity for Android static shortcuts.
 * Isolates Launcher's forced FLAG_ACTIVITY_NEW_TASK | FLAG_ACTIVITY_CLEAR_TASK in an empty
 * taskAffinity so an existing MainActivity task and unsaved JS state are preserved.
 */
class ShortcutReceiverActivity : Activity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)

    val incomingUri: Uri? = intent?.data
    val isValidShortcutUri =
      incomingUri != null &&
        incomingUri.scheme == "${escapeXml(scheme)}" &&
        incomingUri.host == "shortcut"

    val mainIntent = Intent(this, MainActivity::class.java).apply {
      if (isValidShortcutUri) {
        action = Intent.ACTION_VIEW
        data = incomingUri
      } else {
        action = Intent.ACTION_MAIN
        addCategory(Intent.CATEGORY_LAUNCHER)
      }
      addFlags(
        Intent.FLAG_ACTIVITY_NEW_TASK or
          Intent.FLAG_ACTIVITY_CLEAR_TOP or
          Intent.FLAG_ACTIVITY_SINGLE_TOP
      )
    }

    startActivity(mainIntent)
    finish()
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
      @Suppress("DEPRECATION")
      overridePendingTransition(0, 0)
    }
  }
}
`;
}

function findMainActivityFile(dir) {
  if (!fs.existsSync(dir)) return null;
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      const found = findMainActivityFile(fullPath);
      if (found) return found;
    } else if (file === 'MainActivity.kt' || file === 'MainActivity.java') {
      return fullPath;
    }
  }
  return null;
}

function writeShortcutReceiverActivity(projectRoot, scheme, androidPackage) {
  const mainJavaDir = path.join(projectRoot, 'android', 'app', 'src', 'main', 'java');
  if (!fs.existsSync(mainJavaDir)) return;

  const mainActivityPath = findMainActivityFile(mainJavaDir);
  let targetDir = null;
  let resolvedPackage = androidPackage || 'com.bahipen';

  if (mainActivityPath) {
    targetDir = path.dirname(mainActivityPath);
    const mainContent = fs.readFileSync(mainActivityPath, 'utf8');
    const match = mainContent.match(/package\s+([^\s;]+)/);
    if (match?.[1]) {
      resolvedPackage = match[1];
    }
  } else if (resolvedPackage) {
    targetDir = path.join(mainJavaDir, ...resolvedPackage.split('.'));
  }

  if (!targetDir) return;
  fs.mkdirSync(targetDir, { recursive: true });
  fs.writeFileSync(
    path.join(targetDir, 'ShortcutReceiverActivity.kt'),
    getShortcutReceiverActivitySource(resolvedPackage, scheme),
    'utf8'
  );
}

function resolveScheme(config) {
  const raw = config.scheme;
  if (Array.isArray(raw)) return raw[0] || 'bahipen';
  return raw || 'bahipen';
}

function writeAndroidShortcutResources(projectRoot, scheme, androidPackage) {
  const resDir = path.join(projectRoot, 'android', 'app', 'src', 'main', 'res');
  if (!fs.existsSync(resDir)) return;

  const drawableDir = path.join(resDir, 'drawable');
  const valuesDir = path.join(resDir, 'values');
  const xmlDir = path.join(resDir, 'xml');

  fs.mkdirSync(drawableDir, { recursive: true });
  fs.mkdirSync(valuesDir, { recursive: true });
  fs.mkdirSync(xmlDir, { recursive: true });

  for (const s of SHORTCUTS) {
    fs.writeFileSync(
      path.join(drawableDir, `${s.drawableName}.xml`),
      buildShortcutDrawableXml(s),
      'utf8'
    );
  }
  fs.writeFileSync(path.join(valuesDir, 'shortcut_strings.xml'), buildShortcutStringsXml(), 'utf8');
  fs.writeFileSync(
    path.join(xmlDir, 'shortcuts.xml'),
    buildShortcutsXml(scheme, androidPackage),
    'utf8'
  );
  writeShortcutReceiverActivity(projectRoot, scheme, androidPackage);
}

function withAndroidShortcutsManifest(config) {
  return withAndroidManifest(config, (cfg) => {
    const application = cfg.modResults.manifest.application?.[0];
    if (!application) return cfg;

    const activities = application.activity || [];
    const mainActivity = activities.find((a) => a.$?.['android:name'] === '.MainActivity');
    if (mainActivity) {
      const metaList = (mainActivity['meta-data'] || []).filter(
        (m) => m.$?.['android:name'] !== 'android.app.shortcuts'
      );
      metaList.push({
        $: {
          'android:name': 'android.app.shortcuts',
          'android:resource': '@xml/shortcuts',
        },
      });
      mainActivity['meta-data'] = metaList;
    }

    const shortcutActivityAttrs = {
      'android:name': '.ShortcutReceiverActivity',
      'android:theme': '@android:style/Theme.Translucent.NoTitleBar',
      'android:taskAffinity': '',
      'android:exported': 'true',
      'android:noHistory': 'true',
      'android:excludeFromRecents': 'true',
    };
    const existingReceiver = activities.find(
      (a) => a.$?.['android:name'] === '.ShortcutReceiverActivity'
    );
    if (existingReceiver) {
      existingReceiver.$ = shortcutActivityAttrs;
    } else {
      activities.push({ $: shortcutActivityAttrs });
    }
    application.activity = activities;

    return cfg;
  });
}

function withAndroidShortcutsResources(config) {
  return withDangerousMod(config, [
    'android',
    (cfg) => {
      const scheme = resolveScheme(cfg);
      const androidPackage = cfg.android?.package || '';
      writeAndroidShortcutResources(cfg.modRequest.projectRoot, scheme, androidPackage);
      return cfg;
    },
  ]);
}

function withIosShortcutsPlist(config) {
  return withInfoPlist(config, (cfg) => {
    cfg.modResults.UIApplicationShortcutItems = SHORTCUTS.map((s) => ({
      UIApplicationShortcutItemType: s.action,
      UIApplicationShortcutItemTitle: s.shortLabel,
      UIApplicationShortcutItemSubtitle: s.iosSubtitle,
      UIApplicationShortcutItemIconSymbolName: s.iosSymbol,
    }));
    return cfg;
  });
}

function replaceGeneratedBlock(contents, beginMarker, endMarker, replacement) {
  const escapedBegin = beginMarker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const escapedEnd = endMarker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`[ \\t]*${escapedBegin}[\\s\\S]*?${escapedEnd}`, 'm');
  if (!pattern.test(contents)) return null;
  return contents.replace(pattern, replacement);
}

function applyIosAppDelegateShortcuts(contents, scheme) {
  const stateBegin = '// @generated begin bahipen-app-shortcuts-state';
  const stateEnd = '// @generated end bahipen-app-shortcuts-state';
  const coldStartBegin = '// @generated begin bahipen-app-shortcuts-launch';
  const coldStartEnd = '// @generated end bahipen-app-shortcuts-launch';
  const actionBegin = '// @generated begin bahipen-app-shortcuts-action';
  const actionEnd = '// @generated end bahipen-app-shortcuts-action';
  let updated = contents;

  const stateBlock = `  ${stateBegin}
  private var handledLaunchShortcutType: String?
  private var handledLaunchShortcutAt: Date?
  ${stateEnd}`;

  const replacedState = replaceGeneratedBlock(updated, stateBegin, stateEnd, stateBlock);
  if (replacedState) {
    updated = replacedState;
  } else if (updated.includes('  var window: UIWindow?')) {
    updated = updated.replace('  var window: UIWindow?', `${stateBlock}\n  var window: UIWindow?`);
  }

  const launchBlock = `    ${coldStartBegin}
    var effectiveLaunchOptions = launchOptions ?? [:]
    if let shortcutItem = launchOptions?[.shortcutItem] as? UIApplicationShortcutItem,
       let shortcutUrl = URL(string: "${scheme}://shortcut/\\(shortcutItem.type)") {
      effectiveLaunchOptions[.url] = shortcutUrl
      handledLaunchShortcutType = shortcutItem.type
      handledLaunchShortcutAt = Date()
      // Populate ExpoLinkingRegistry.shared.initialURL synchronously before React Native mounts.
      _ = super.application(application, open: shortcutUrl, options: [:])
    }
    ${coldStartEnd}`;

  const replacedLaunch = replaceGeneratedBlock(updated, coldStartBegin, coldStartEnd, launchBlock);
  if (replacedLaunch) {
    updated = replacedLaunch;
  } else if (updated.includes('    factory.startReactNative(')) {
    updated = updated.replace(
      '    factory.startReactNative(',
      `${launchBlock}\n    factory.startReactNative(`
    );
    updated = updated.replace('launchOptions: launchOptions)', 'launchOptions: effectiveLaunchOptions)');
    updated = updated.replace(
      'return super.application(application, didFinishLaunchingWithOptions: launchOptions)',
      'return super.application(application, didFinishLaunchingWithOptions: effectiveLaunchOptions)'
    );
  }

  const actionBlock = `  ${actionBegin}
  public override func application(
    _ application: UIApplication,
    performActionFor shortcutItem: UIApplicationShortcutItem,
    completionHandler: @escaping (Bool) -> Void
  ) {
    if let launchedType = handledLaunchShortcutType,
       let launchedAt = handledLaunchShortcutAt,
       launchedType == shortcutItem.type,
       Date().timeIntervalSince(launchedAt) < 2.0 {
      handledLaunchShortcutType = nil
      handledLaunchShortcutAt = nil
      completionHandler(true)
      return
    }
    handledLaunchShortcutType = nil
    handledLaunchShortcutAt = nil

    if let shortcutUrl = URL(string: "${scheme}://shortcut/\\(shortcutItem.type)") {
      let handled = super.application(application, open: shortcutUrl, options: [:]) || RCTLinkingManager.application(application, open: shortcutUrl, options: [:])
      completionHandler(handled)
      return
    }
    completionHandler(false)
  }
  ${actionEnd}`;

  const replacedAction = replaceGeneratedBlock(updated, actionBegin, actionEnd, actionBlock);
  if (replacedAction) {
    updated = replacedAction;
  } else if (updated.includes('  // Universal Links')) {
    updated = updated.replace('  // Universal Links', `\n${actionBlock}\n\n  // Universal Links`);
  }

  return updated;
}

function withIosShortcutsAppDelegate(config) {
  return withAppDelegate(config, (cfg) => {
    const scheme = resolveScheme(cfg);
    cfg.modResults.contents = applyIosAppDelegateShortcuts(cfg.modResults.contents, scheme);
    return cfg;
  });
}

function withAppShortcuts(config) {
  let next = withAndroidShortcutsManifest(config);
  next = withAndroidShortcutsResources(next);
  next = withIosShortcutsPlist(next);
  next = withIosShortcutsAppDelegate(next);
  return next;
}

withAppShortcuts.SHORTCUTS = SHORTCUTS;
withAppShortcuts.buildShortcutsXml = buildShortcutsXml;
withAppShortcuts.getShortcutReceiverActivitySource = getShortcutReceiverActivitySource;
withAppShortcuts.writeAndroidShortcutResources = writeAndroidShortcutResources;
withAppShortcuts.applyIosAppDelegateShortcuts = applyIosAppDelegateShortcuts;

module.exports = withAppShortcuts;
