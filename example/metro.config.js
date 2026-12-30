const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');
const { withStorybook } = require('@storybook/react-native/metro/withStorybook');
const { withUniwindConfig } = require('uniwind/metro');

const root = path.resolve(__dirname, '..');
const config = getDefaultConfig(__dirname);

// The library is used from its source, under its own name.
config.watchFolders = [...new Set([...(config.watchFolders ?? []), root])];
const resolve = config.resolver.resolveRequest;
const entries = {
  '@lurtia/lurt-native': 'src/index.ts',
  '@lurtia/lurt-native/markdown': 'src/markdown.ts',
  '@lurtia/lurt-native/rich-text-editor': 'src/rich-text-editor.ts',
  '@lurtia/lurt-native/expo-pickers': 'src/expo-pickers.ts',
};
config.resolver.resolveRequest = (context, moduleName, platform) =>
  Object.hasOwn(entries, moduleName)
    ? { type: 'sourceFile', filePath: path.join(root, entries[moduleName]) }
    : (resolve ?? context.resolveRequest)(context, moduleName, platform);

// Uniwind has to be the outermost wrapper.
module.exports = withUniwindConfig(withStorybook(config), {
  cssEntryFile: './global.css',
  dtsFile: './uniwind-types.d.ts',
});
