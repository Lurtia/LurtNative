import type { Preview } from '@storybook/react-native-web-vite';
import { useEffect, type ReactNode } from 'react';
import { View } from 'react-native';
import { Uniwind } from 'uniwind';

import { LurtProvider } from '../src/components/layout/provider';
import { useColor } from '../src/theme/use-theme';
import './global.css';

/** The page takes the colour of the theme. */
function Page({ children }: { children: ReactNode }) {
  const background = useColor('bg');
  useEffect(() => {
    document.body.style.backgroundColor = background;
  }, [background]);
  return <View className="min-h-screen bg-bg p-6">{children}</View>;
}

const preview: Preview = {
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    // The theme switcher owns the page background.
    backgrounds: { disable: true },
  },
  globalTypes: {
    theme: {
      description: 'Theme',
      toolbar: { title: 'Theme', icon: 'circlehollow', items: ['light', 'dark'] },
    },
  },
  initialGlobals: { theme: 'light' },
  decorators: [
    (Story, { globals }) => {
      const theme = globals.theme === 'dark' ? 'dark' : 'light';
      useEffect(() => Uniwind.setTheme(theme), [theme]);
      return (
        <LurtProvider>
          <Page>
            <Story />
          </Page>
        </LurtProvider>
      );
    },
  ],
};

export default preview;
