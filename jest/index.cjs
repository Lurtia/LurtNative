// Jest for an app that uses Lurt Native, around the app's own config:
//
//   module.exports = withLurt({ preset: 'jest-expo' });
const { existsSync } = require('node:fs');
const { dirname, join } = require('node:path');

// These ship ES modules or TypeScript, so Jest has to transform them.
const transformed = [
  '@lurtia/lurt-native',
  '@gorhom/bottom-sheet',
  'lucide-react-native',
  'uniwind',
  'react-native-enriched-html',
  'react-native-gesture-handler',
  'react-native-reanimated',
  'react-native-safe-area-context',
  'react-native-svg',
  'react-native-worklets',
].join('|');

function presetOf(name, rootDir) {
  if (!name) return {};
  return require(require.resolve(`${name}/jest-preset`, { paths: [rootDir] }));
}

module.exports = function withLurt(config = {}) {
  const preset = presetOf(config.preset, config.rootDir ?? process.cwd());
  const ignored = config.transformIgnorePatterns ??
    preset.transformIgnorePatterns ?? ['/node_modules/'];

  // Jest does not load the .mjs files that lucide gives React Native.
  const lucide = dirname(require.resolve('lucide-react-native'));
  const moduleNameMapper = {
    // The app imports its global.css, which Jest cannot read.
    '\\.css$': require.resolve('./style.cjs'),
    '^lucide-react-native$': join(lucide, 'lucide-react-native.js'),
    '^lucide-react-native/icons/(.*)$': join(lucide, 'icons/$1.js'),
  };
  // `Markdown` and `RichTextEditor` need it, and it ships a build Jest can load.
  try {
    const umd = join(dirname(require.resolve('marked')), 'marked.umd.js');
    if (existsSync(umd)) moduleNameMapper['^marked$'] = umd;
  } catch {
    // Not installed.
  }

  const resolver = config.resolver ?? preset.resolver;
  // Jest reads the resolver by its path, so the one it stands in front of goes by.
  if (resolver) process.env.LURT_JEST_RESOLVER = resolver;

  return {
    ...config,
    resolver: require.resolve('./resolver.cjs'),
    setupFiles: [...(config.setupFiles ?? []), require.resolve('./setup.cjs')],
    transformIgnorePatterns: ignored.map((pattern) =>
      pattern.replaceAll('node_modules/', `node_modules/(?!(?:${transformed})/)`),
    ),
    moduleNameMapper: { ...moduleNameMapper, ...config.moduleNameMapper },
  };
};
