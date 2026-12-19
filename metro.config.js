const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('onnx'); // bundle the model inside the app

// The website is a separate project with its own packages.
const website = path.join(__dirname, 'website').replace(/[\\^$.*+?()[\]{}|]/g, '\\$&');
config.resolver.blockList = [config.resolver.blockList ?? []].flat().concat(new RegExp(`^${website}[\\\\/].*`));

module.exports = withNativeWind(config, { input: './global.css' });
