import { useEffect, useState } from 'react';

/**
 * Whether a demo is on: by hand, or as the link of the showcase says
 * (`open=name`). `open=name-demo` turns it on and off again, for a recording.
 */
export function useDemo(requested: string | undefined, name: string, initial = false) {
  const [on, setOn] = useState(initial);

  useEffect(() => {
    if (requested !== name && requested !== `${name}-demo`) return;
    const timers = [setTimeout(() => setOn(!initial), 1000)];
    if (requested.endsWith('-demo')) timers.push(setTimeout(() => setOn(initial), 3000));
    return () => timers.forEach(clearTimeout);
  }, [requested, name, initial]);

  return [on, setOn] as const;
}
