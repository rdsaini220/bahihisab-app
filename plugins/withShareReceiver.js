const { withAndroidManifest, withMainActivity, withDangerousMod } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

/**
 * Trampoline Activity code to forward incoming share intents into BahiHisab's main task
 * with FLAG_ACTIVITY_NEW_TASK and FLAG_ACTIVITY_SINGLE_TOP.
 */
function getShareReceiverActivitySource(packageName) {
  return `package ${packageName}

import android.app.Activity
import android.content.ClipData
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle

class ShareReceiverActivity : Activity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)

    val mainIntent = Intent(this, MainActivity::class.java).apply {
      action = intent.action
      setDataAndType(intent.data, intent.type)

      var clip = intent.clipData
      if (clip == null) {
        val streamUri = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
          intent.getParcelableExtra(Intent.EXTRA_STREAM, Uri::class.java)
        } else {
          @Suppress("DEPRECATION")
          intent.getParcelableExtra(Intent.EXTRA_STREAM) as? Uri
        }
        if (streamUri != null) {
          clip = ClipData.newRawUri("shared", streamUri)
        }
      }
      clipData = clip
      intent.extras?.let { putExtras(it) }

      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP)
      addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP)
      addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
    }

    startActivity(mainIntent)
    finish()
  }
}
`;
}

function withShareReceiverManifest(config) {
  return withAndroidManifest(config, (config) => {
    const manifest = config.modResults.manifest;
    const application = manifest.application?.[0];
    if (!application) return config;

    // 1. Remove SEND and SEND_MULTIPLE intent-filters from MainActivity to prevent external apps
    // from launching MainActivity directly inside the caller's task stack.
    const activities = application.activity || [];
    const mainActivity = activities.find((a) => a.$?.['android:name'] === '.MainActivity');
    if (mainActivity && Array.isArray(mainActivity['intent-filter'])) {
      mainActivity['intent-filter'] = mainActivity['intent-filter'].filter((filter) => {
        const actions = filter.action || [];
        const isSendAction = actions.some((act) => {
          const name = act.$?.['android:name'];
          return (
            name === 'android.intent.action.SEND' ||
            name === 'android.intent.action.SEND_MULTIPLE'
          );
        });
        return !isSendAction;
      });
    }

    // 2. Ensure ShareReceiverActivity is registered in the manifest
    let shareReceiver = activities.find(
      (a) => a.$?.['android:name'] === '.ShareReceiverActivity'
    );

    const shareIntentFilters = [
      {
        action: [{ $: { 'android:name': 'android.intent.action.SEND' } }],
        category: [{ $: { 'android:name': 'android.intent.category.DEFAULT' } }],
        data: [
          { $: { 'android:mimeType': 'image/*' } },
          { $: { 'android:mimeType': 'text/*' } }
        ]
      },
      {
        action: [{ $: { 'android:name': 'android.intent.action.SEND_MULTIPLE' } }],
        category: [{ $: { 'android:name': 'android.intent.category.DEFAULT' } }],
        data: [
          { $: { 'android:mimeType': 'image/*' } }
        ]
      }
    ];

    if (!shareReceiver) {
      shareReceiver = {
        $: {
          'android:name': '.ShareReceiverActivity',
          'android:theme': '@android:style/Theme.Translucent.NoTitleBar',
          'android:exported': 'true',
          'android:noHistory': 'true',
          'android:excludeFromRecents': 'true'
        },
        'intent-filter': shareIntentFilters
      };
      activities.push(shareReceiver);
    } else {
      shareReceiver['intent-filter'] = shareIntentFilters;
    }

    application.activity = activities;
    return config;
  });
}

function withShareReceiverMainActivity(config) {
  return withMainActivity(config, (config) => {
    let contents = config.modResults.contents;

    // Check if onNewIntent is already defined
    if (!contents.includes('fun onNewIntent')) {
      const onNewIntentMethod = `
  override fun onNewIntent(intent: android.content.Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
  }
`;
      // Insert before the last closing brace of MainActivity class
      const lastBraceIndex = contents.lastIndexOf('}');
      if (lastBraceIndex !== -1) {
        contents =
          contents.substring(0, lastBraceIndex) +
          onNewIntentMethod +
          contents.substring(lastBraceIndex);
        config.modResults.contents = contents;
      }
    }

    return config;
  });
}

function withShareReceiverSourceFile(config) {
  return withDangerousMod(config, [
    'android',
    async (config) => {
      const projectRoot = config.modRequest.platformProjectRoot;
      const mainJavaDir = path.join(projectRoot, 'app/src/main/java');

      if (!fs.existsSync(mainJavaDir)) return config;

      // Find MainActivity.kt or MainActivity.java to discover package directory
      function findMainActivity(dir) {
        const files = fs.readdirSync(dir);
        for (const file of files) {
          const fullPath = path.join(dir, file);
          const stat = fs.statSync(fullPath);
          if (stat.isDirectory()) {
            const found = findMainActivity(fullPath);
            if (found) return found;
          } else if (file === 'MainActivity.kt' || file === 'MainActivity.java') {
            return fullPath;
          }
        }
        return null;
      }

      const mainActivityPath = findMainActivity(mainJavaDir);
      if (mainActivityPath) {
        const mainActivityDir = path.dirname(mainActivityPath);
        const mainContent = fs.readFileSync(mainActivityPath, 'utf8');
        const match = mainContent.match(/package\s+([^\s;]+)/);
        const packageName = match ? match[1] : 'com.bahihisab.app';

        const shareReceiverPath = path.join(mainActivityDir, 'ShareReceiverActivity.kt');
        const shareReceiverSource = getShareReceiverActivitySource(packageName);
        fs.writeFileSync(shareReceiverPath, shareReceiverSource, 'utf8');
      }

      return config;
    }
  ]);
}

function withShareReceiver(config) {
  config = withShareReceiverManifest(config);
  config = withShareReceiverMainActivity(config);
  config = withShareReceiverSourceFile(config);
  return config;
}

module.exports = withShareReceiver;
