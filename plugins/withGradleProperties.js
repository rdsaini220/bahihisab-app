const { withGradleProperties } = require('expo/config-plugins');

function withCustomGradleProperties(config) {
  return withGradleProperties(config, (config) => {
    const properties = config.modResults;

    const setProperty = (key, value) => {
      const index = properties.findIndex((p) => p.key === key);
      if (index > -1) {
        properties[index].value = value;
      } else {
        properties.push({ type: 'property', key, value });
      }
    };

    // Increase Gradle memory settings to prevent Metaspace OutOfMemoryError
    setProperty('org.gradle.jvmargs', '-Xmx4g -XX:MaxMetaspaceSize=1g -XX:+HeapDumpOnOutOfMemoryError');

    // Enable R8 code minification/obfuscation and resource shrinking in release builds
    setProperty('android.enableMinifyInReleaseBuilds', 'true');
    setProperty('android.enableShrinkResourcesInReleaseBuilds', 'true');

    return config;
  });
}

module.exports = withCustomGradleProperties;
