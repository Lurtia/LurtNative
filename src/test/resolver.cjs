// Jest resolves files as iOS would, which picks the start-up code of Reanimated
// that needs a device. Its own Jest setup is written for the other one.
const reanimatedSource = /react-native-reanimated[\\/](src|lib[\\/]module)$/;

module.exports = (request, options) => {
  const startUp = request === './initializers' && reanimatedSource.test(options.basedir);
  return options.defaultResolver(
    request,
    startUp
      ? { ...options, extensions: options.extensions?.filter((ext) => !ext.includes('native')) }
      : options,
  );
};
