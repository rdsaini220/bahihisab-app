const { withAndroidManifest, withDangerousMod } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

const RELEASE_NETWORK_SECURITY_CONFIG = `<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
  <!-- Release / Production: strictly block all unencrypted HTTP traffic and trust only system CAs -->
  <base-config cleartextTrafficPermitted="false">
    <trust-anchors>
      <certificates src="system" />
    </trust-anchors>
  </base-config>
</network-security-config>
`;

const DEBUG_NETWORK_SECURITY_CONFIG = `<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
  <!-- Debug / Development: allow Metro Bundler HTTP traffic (localhost, 10.0.2.2, LAN IP) and proxy tools -->
  <base-config cleartextTrafficPermitted="true">
    <trust-anchors>
      <certificates src="system" />
      <certificates src="user" />
    </trust-anchors>
  </base-config>
</network-security-config>
`;

/** Configures Android TLS trust anchors for release builds and debug tooling. */
module.exports = function withNetworkSecurityConfig(config) {
  config = withDangerousMod(config, [
    'android',
    async (modConfig) => {
      const mainXmlDir = path.join(
        modConfig.modRequest.platformProjectRoot,
        'app/src/main/res/xml'
      );
      const debugXmlDir = path.join(
        modConfig.modRequest.platformProjectRoot,
        'app/src/debug/res/xml'
      );

      // 1. Release config in src/main/res/xml
      await fs.promises.mkdir(mainXmlDir, { recursive: true });
      await fs.promises.writeFile(
        path.join(mainXmlDir, 'network_security_config.xml'),
        RELEASE_NETWORK_SECURITY_CONFIG,
        'utf8'
      );

      // 2. Debug override in src/debug/res/xml (allows Metro bundler over LAN HTTP)
      await fs.promises.mkdir(debugXmlDir, { recursive: true });
      await fs.promises.writeFile(
        path.join(debugXmlDir, 'network_security_config.xml'),
        DEBUG_NETWORK_SECURITY_CONFIG,
        'utf8'
      );

      return modConfig;
    },
  ]);

  return withAndroidManifest(config, (modConfig) => {
    const application = modConfig.modResults.manifest.application?.[0];
    if (!application)
      throw new Error('Network security plugin could not find the Android application');

    application.$ ??= {};
    application.$['android:networkSecurityConfig'] = '@xml/network_security_config';
    return modConfig;
  });
};
