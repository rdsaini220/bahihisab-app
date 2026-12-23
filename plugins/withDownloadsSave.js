const { withMainApplication, withDangerousMod, withInfoPlist } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

function getDownloadsModuleSource(packageName) {
  return `package ${packageName}

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import android.util.Base64
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class BahiHisabDownloadsModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  companion object {
    private const val DOWNLOAD_CHANNEL_ID = "bahihisab_downloads"
    private const val DOWNLOAD_CHANNEL_NAME = "File Downloads"
  }

  override fun getName(): String = "BahiHisabDownloads"

  private fun buildViewIntent(uri: Uri, mimeType: String, fileName: String): Intent {
    return Intent(Intent.ACTION_VIEW).apply {
      setDataAndType(uri, mimeType)
      clipData = ClipData.newRawUri(fileName, uri)
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_GRANT_READ_URI_PERMISSION)
    }
  }

  private fun showDownloadCompleteNotification(
    uri: Uri,
    mimeType: String,
    fileName: String
  ): Boolean {
    return try {
      val context = reactApplicationContext
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
        val hasNotifPermission = ContextCompat.checkSelfPermission(
          context,
          Manifest.permission.POST_NOTIFICATIONS
        ) == PackageManager.PERMISSION_GRANTED
        if (!hasNotifPermission) return false
      }

      if (!NotificationManagerCompat.from(context).areNotificationsEnabled()) {
        return false
      }

      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        val manager =
          context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
        if (manager != null && manager.getNotificationChannel(DOWNLOAD_CHANNEL_ID) == null) {
          val channel = NotificationChannel(
            DOWNLOAD_CHANNEL_ID,
            DOWNLOAD_CHANNEL_NAME,
            NotificationManager.IMPORTANCE_HIGH
          ).apply {
            description = "Notifications for downloaded reports and backups"
          }
          manager.createNotificationChannel(channel)
        }
      }

      val viewIntent = buildViewIntent(uri, mimeType, fileName)
      val requestCode = (System.currentTimeMillis() and 0x7FFFFFFF).toInt()
      val pendingFlags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      val pendingIntent = PendingIntent.getActivity(context, requestCode, viewIntent, pendingFlags)

      val notification = NotificationCompat.Builder(context, DOWNLOAD_CHANNEL_ID)
        .setSmallIcon(android.R.drawable.stat_sys_download_done)
        .setContentTitle(fileName)
        .setContentText("Download complete • Tap to open")
        .setPriority(NotificationCompat.PRIORITY_HIGH)
        .setAutoCancel(true)
        .setContentIntent(pendingIntent)
        .build()

      NotificationManagerCompat.from(context).notify(requestCode, notification)
      true
    } catch (_: Exception) {
      // Never fail file export if notification display is blocked or unsupported
      false
    }
  }

  @ReactMethod
  fun saveToDownloads(
    content: String,
    fileName: String,
    mimeType: String,
    isBase64: Boolean,
    promise: Promise
  ) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
      promise.reject(
        "LEGACY_ANDROID_SAF_REQUIRED",
        "MediaStore.Downloads requires Android 10 (API 29) or higher."
      )
      return
    }

    try {
      val safeName = fileName.replace(Regex("[^a-zA-Z0-9._-]"), "_")
      val bytes = if (isBase64) {
        Base64.decode(content, Base64.DEFAULT)
      } else {
        content.toByteArray(Charsets.UTF_8)
      }

      val resolver = reactApplicationContext.contentResolver
      val values = ContentValues().apply {
        put(MediaStore.MediaColumns.DISPLAY_NAME, safeName)
        put(MediaStore.MediaColumns.MIME_TYPE, mimeType)
        put(MediaStore.MediaColumns.RELATIVE_PATH, "\${Environment.DIRECTORY_DOWNLOADS}/BahiHisab")
        put(MediaStore.MediaColumns.IS_PENDING, 1)
      }

      val uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
        ?: throw IllegalStateException("Failed to create Downloads MediaStore entry")

      try {
        resolver.openOutputStream(uri)?.use { stream ->
          stream.write(bytes)
          stream.flush()
        } ?: throw IllegalStateException("Failed to open Downloads output stream")

        val completed = ContentValues().apply {
          put(MediaStore.MediaColumns.IS_PENDING, 0)
        }
        resolver.update(uri, completed, null, null)
      } catch (writeErr: Exception) {
        resolver.delete(uri, null, null)
        throw writeErr
      }

      val notifShown = showDownloadCompleteNotification(uri, mimeType, safeName)

      val result = Arguments.createMap().apply {
        putString("uri", uri.toString())
        putString("relativePath", "Downloads/BahiHisab/\$safeName")
        putBoolean("notificationShown", notifShown)
      }
      promise.resolve(result)
    } catch (e: Exception) {
      promise.reject(
        "DOWNLOAD_SAVE_ERROR",
        e.message ?: "Failed to save file into Downloads folder",
        e
      )
    }
  }

  @ReactMethod
  fun openDownloadedFile(uriString: String, mimeType: String, promise: Promise) {
    try {
      val uri = Uri.parse(uriString)
      val viewIntent = buildViewIntent(uri, mimeType, "export")
      reactApplicationContext.startActivity(viewIntent)
      promise.resolve(true)
    } catch (e: ActivityNotFoundException) {
      promise.reject("NO_APP_AVAILABLE", "No app found to open this file type.", e)
    } catch (e: Exception) {
      promise.reject("OPEN_FILE_ERROR", e.message ?: "Failed to open downloaded file", e)
    }
  }
}
`;
}

function getDownloadsPackageSource(packageName) {
  return `package ${packageName}

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager

class BahiHisabDownloadsPackage : ReactPackage {
  override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> =
    listOf(BahiHisabDownloadsModule(reactContext))

  override fun createViewManagers(
    reactContext: ReactApplicationContext
  ): List<ViewManager<*, *>> = emptyList()
}
`;
}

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

function withDownloadsKotlinFiles(config) {
  return withDangerousMod(config, [
    'android',
    async (config) => {
      const platformRoot = config.modRequest.platformProjectRoot;
      const mainJavaDir = path.join(platformRoot, 'app/src/main/java');
      if (!fs.existsSync(mainJavaDir)) return config;

      const mainActivityPath = findMainActivity(mainJavaDir);
      if (!mainActivityPath) return config;

      const packageDir = path.dirname(mainActivityPath);
      const mainContent = fs.readFileSync(mainActivityPath, 'utf8');
      const match = mainContent.match(/package\s+([^\s;]+)/);
      const packageName = match ? match[1] : 'com.bahihisab.app';

      fs.writeFileSync(
        path.join(packageDir, 'BahiHisabDownloadsModule.kt'),
        getDownloadsModuleSource(packageName),
        'utf8'
      );
      fs.writeFileSync(
        path.join(packageDir, 'BahiHisabDownloadsPackage.kt'),
        getDownloadsPackageSource(packageName),
        'utf8'
      );

      return config;
    },
  ]);
}

function withDownloadsMainApplication(config) {
  return withMainApplication(config, (config) => {
    let contents = config.modResults.contents;
    if (contents.includes('BahiHisabDownloadsPackage()')) {
      return config;
    }

    const packageApplyRegex = /(PackageList\(this\)\.packages\.apply\s*\{)/;
    if (packageApplyRegex.test(contents)) {
      contents = contents.replace(
        packageApplyRegex,
        '$1\n              add(BahiHisabDownloadsPackage())'
      );
      config.modResults.contents = contents;
    }

    return config;
  });
}

function withIosFilesAppVisibility(config) {
  return withInfoPlist(config, (config) => {
    config.modResults.UIFileSharingEnabled = true;
    config.modResults.LSSupportsOpeningDocumentsInPlace = true;
    return config;
  });
}

function withDownloadsSave(config) {
  config = withDownloadsKotlinFiles(config);
  config = withDownloadsMainApplication(config);
  config = withIosFilesAppVisibility(config);
  return config;
}

module.exports = withDownloadsSave;
