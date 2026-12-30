import { fileURLToPath } from 'node:url';
import type { StorybookConfig } from '@storybook/react-native-web-vite';
import tailwindcss from '@tailwindcss/vite';
import { uniwind } from 'uniwind/vite';
import { mergeConfig } from 'vite';

// react-native-svg requires this native module lazily. The browser bundle pulls
// it in anyway, and it asks Uniwind's `react-native` for what that does not have.
const stub = fileURLToPath(new URL('./native-stub.js', import.meta.url));
const stubNativeSvg = {
  name: 'stub-native-svg-sound',
  enforce: 'pre' as const,
  resolveId: (source: string) =>
    source.endsWith('/fabric/NativeSvgSoundModule') ? stub : undefined,
};

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.tsx'],
  addons: ['@storybook/addon-docs'],
  framework: {
    name: '@storybook/react-native-web-vite',
    // Animations in the browser need the worklets plugin, as on a device.
    options: { pluginReactOptions: { babel: { plugins: ['react-native-worklets/plugin'] } } },
  },
  core: { disableTelemetry: true },
  viteFinal: (vite) =>
    mergeConfig(vite, {
      optimizeDeps: { rolldownOptions: { plugins: [stubNativeSvg] } },
      plugins: [
        stubNativeSvg,
        tailwindcss(),
        uniwind({
          cssEntryFile: './.storybook/global.css',
          dtsFile: './.storybook/uniwind-types.d.ts',
        }),
      ],
    }),
};

export default config;
