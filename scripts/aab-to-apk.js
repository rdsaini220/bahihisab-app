#!/usr/bin/env node

/**
 * Creates a universal, debug-signed APK from the newest AAB in the project root.
 * Set BUNDLETOOL_JAR when bundletool is stored outside /private/tmp.
 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const bundletoolJar = process.env.BUNDLETOOL_JAR || '/private/tmp/bundletool-all-1.17.2.jar';

if (!bundletoolJar || !fs.existsSync(bundletoolJar)) {
  console.error(
    `Bundletool was not found at ${bundletoolJar}. Set BUNDLETOOL_JAR to the path of bundletool-all-<version>.jar or place it in /private/tmp/bundletool-all-1.17.2.jar.`
  );
  process.exit(1);
}

const aabFiles = fs
  .readdirSync(root)
  .filter((file) => file.endsWith('.aab'))
  .map((file) => ({
    file,
    modified: fs.statSync(path.join(root, file)).mtimeMs,
  }))
  .sort((a, b) => b.modified - a.modified);

if (aabFiles.length === 0) {
  console.error('No .aab file found in the project root. Build the AAB first.');
  process.exit(1);
}

const inputAab = path.join(root, aabFiles[0].file);
const name = path.basename(inputAab, '.aab');
const apksFile = path.join('/private/tmp', `${name}-debug-signed-${Date.now()}.apks`);
const outputApk = path.join(root, `${name}-debug-signed.apk`);
const debugKeystore = path.join(root, 'android/app/debug.keystore');

const ksArgs = fs.existsSync(debugKeystore)
  ? [
      `--ks=${debugKeystore}`,
      '--ks-pass=pass:android',
      '--ks-key-alias=androiddebugkey',
      '--key-pass=pass:android',
    ]
  : [];

execFileSync(
  'java',
  [
    '-jar',
    bundletoolJar,
    'build-apks',
    `--bundle=${inputAab}`,
    `--output=${apksFile}`,
    '--mode=universal',
    ...ksArgs,
  ],
  { stdio: 'inherit' }
);

const universalApk = execFileSync('unzip', ['-p', apksFile, 'universal.apk'], {
  maxBuffer: 512 * 1024 * 1024,
});
fs.writeFileSync(outputApk, universalApk);
console.log(`✓ Created ${path.basename(outputApk)}`);
