// onnxruntime-react-native ships a legacy unimodule.json, so Expo's autolinking
// takes it for an Expo module and skips it. The app then crashes at start because
// NativeModules.Onnxruntime is null. Declaring the platform links it explicitly.
module.exports = {
  dependencies: {
    'onnxruntime-react-native': { platforms: { android: {} } },
  },
};
