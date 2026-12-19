import appJson from '../app.json';

type Plugin = string | [string, Record<string, unknown>];

const options = (name: string) => {
  const found = (appJson.expo.plugins as Plugin[]).find((p) => Array.isArray(p) && p[0] === name);
  return (found?.[1] ?? {}) as Record<string, unknown>;
};

// `false` removes the CAMERA permission from the whole app, not just from the picker.
test.each(['expo-camera', 'expo-image-picker'])('%s does not block the camera', (plugin) => {
  expect(options(plugin).cameraPermission).toEqual(expect.any(String));
  expect(appJson.expo.android.blockedPermissions).not.toContain('android.permission.CAMERA');
});
