import { useEffect, useMemo, useState } from 'react';
import { Linking, Platform, Settings } from 'react-native';

/**
 * What the showcase can be told to show, so that a script can take pictures of
 * it: by a link (`lurtnative://showcase?theme=dark&open=sheet`) or, on iOS, by
 * launch arguments (`-lurtTheme dark -lurtOpen sheet`).
 */
export interface ShowcaseParams {
  theme?: 'light' | 'dark';
  /** What to open: `sheet`, `select`, `search`, `multiple`, `toast` or `storybook` or `rich`. */
  open?: string;
  /** The section to scroll to. */
  section?: string;
  /** `forms` for the screen of form controls. */
  screen?: string;
}

const argument = (name: string) => {
  if (Platform.OS !== 'ios') return undefined;
  const value: unknown = Settings.get(name);
  return typeof value === 'string' ? value : undefined;
};

// React Native's own links: Expo Go hands the one it was opened with to these.
function useUrl() {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    void Linking.getInitialURL().then((initial) => setUrl(initial ?? null));
    const listener = Linking.addEventListener('url', (event) => setUrl(event.url));
    return () => listener.remove();
  }, []);
  return url;
}

function query(url: string | null) {
  const pairs = url?.split('?')[1]?.split('&') ?? [];
  return new Map(pairs.map((pair) => pair.split('=').map(decodeURIComponent) as [string, string]));
}

export function useShowcaseParams(): ShowcaseParams {
  const url = useUrl();
  return useMemo(() => {
    const linked = query(url);
    const read = (name: string, launch: string) => linked.get(name) ?? argument(launch);
    const theme = read('theme', 'lurtTheme');
    return {
      theme: theme === 'light' || theme === 'dark' ? theme : undefined,
      open: read('open', 'lurtOpen'),
      section: read('section', 'lurtSection'),
      screen: read('screen', 'lurtScreen'),
    };
  }, [url]);
}
