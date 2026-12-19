const { withProjectBuildGradle } = require('expo/config-plugins');

/**
 * Windows limits paths to 260 characters, and Reanimated's C++ object files go
 * past that. CMake can replace long folder names with a hash, but only does so
 * by itself when building for Windows, not when building for Android on Windows.
 */
const SNIPPET = `
// plugins/withShortObjectPaths.js
if (org.gradle.internal.os.OperatingSystem.current().isWindows()) {
  subprojects {
    ['com.android.library', 'com.android.application'].each { id ->
      plugins.withId(id) {
        android.defaultConfig.externalNativeBuild.cmake.arguments "-DCMAKE_OBJECT_PATH_MAX=240"
      }
    }
  }
}
`;

module.exports = (config) =>
  withProjectBuildGradle(config, (c) => {
    if (!c.modResults.contents.includes('withShortObjectPaths')) {
      c.modResults.contents = c.modResults.contents.replace(/\nallprojects \{/, `${SNIPPET}\nallprojects {`);
    }
    return c;
  });
