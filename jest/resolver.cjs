// Jest resolves files as iOS would, which picks code of Reanimated and Worklets
// that needs a device. Their own resolver picks the other one; the resolver of
// the app's preset, named by `withLurt`, still has the last word.
function optional(name) {
  try {
    return require(name);
  } catch {
    return null;
  }
}

const libraries =
  optional('react-native-reanimated/jest/resolver') ??
  optional('react-native-worklets/jest/resolver');
const previous = process.env.LURT_JEST_RESOLVER
  ? require(process.env.LURT_JEST_RESOLVER)
  : (request, options) => options.defaultResolver(request, options);

module.exports = (request, options) => {
  const { defaultResolver } = options;
  const chained = {
    ...options,
    defaultResolver: (path, own) => previous(path, { ...own, defaultResolver }),
  };
  return libraries ? libraries(request, chained) : chained.defaultResolver(request, options);
};
