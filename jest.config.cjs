module.exports = {
  preset: '@react-native/jest-preset',
  roots: ['<rootDir>/src'],
  setupFiles: ['react-native-gesture-handler/jestSetup', '<rootDir>/src/test/setup.ts'],
  resolver: '<rootDir>/src/test/resolver.cjs',
  // Its React Native entry is an .mjs file, which Jest does not load.
  moduleNameMapper: {
    '^lucide-react-native$':
      '<rootDir>/node_modules/lucide-react-native/dist/cjs/lucide-react-native.js',
    '^lucide-react-native/icons/(.*)$':
      '<rootDir>/node_modules/lucide-react-native/dist/cjs/icons/$1.js',
    '^marked$': '<rootDir>/node_modules/marked/lib/marked.umd.js',
  },
  transformIgnorePatterns: [
    'node_modules/(?!(@react-native|react-native|@rn-primitives|lucide-react-native|@gorhom|uniwind)[/-])',
  ],
};
