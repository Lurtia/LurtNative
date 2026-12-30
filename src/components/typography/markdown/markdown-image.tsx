import { useState } from 'react';
import { Image, View } from 'react-native';
import { withUniwind } from 'uniwind';

import { AutoHeight } from '../../../lib/auto-height';
import { AnimatedView } from '../../../lib/animated';
import { fade } from '../../../lib/motion';

const Picture = withUniwind(Image);
const motion = fade('base', 'fast');
// The web library's `max-h-120`.
const tallest = 480;

/** An image on a line of its own, at its own size where that fits. */
export function MarkdownImage({
  src,
  alt,
  onError,
}: {
  src: string;
  alt: string;
  onError: () => void;
}) {
  const [natural, setNatural] = useState<{ width: number; height: number }>();
  const [room, setRoom] = useState(0);
  const fit = natural
    ? Math.min(1, room / natural.width || 1, tallest / natural.height)
    : undefined;

  return (
    <View className="w-full" onLayout={(event) => setRoom(event.nativeEvent.layout.width)}>
      <AutoHeight>
        <AnimatedView key={natural ? 'loaded' : 'loading'} entering={motion.entering}>
          <Picture
            accessible={alt !== ''}
            accessibilityRole="image"
            accessibilityLabel={alt}
            source={{ uri: src }}
            onError={onError}
            onLoad={(event) => {
              const { width, height } = event.nativeEvent.source;
              if (width > 0 && height > 0) setNatural({ width, height });
            }}
            className="rounded-lg"
            // A box of one point until its size is known, so that it loads.
            style={
              natural && fit
                ? { width: natural.width * fit, height: natural.height * fit }
                : { width: 1, height: 1 }
            }
          />
        </AnimatedView>
      </AutoHeight>
    </View>
  );
}
