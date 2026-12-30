import type { Meta, StoryObj } from '@storybook/react-native';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { ClipboardProvider } from '../../../lib/clipboard';
import { Button } from '../../forms/button';
import { Markdown } from './markdown';

const sample = `# Release notes

Version **2.1** adds _mentions_, ~~drafts~~ and \`onTaskToggle\`. Ask [@Ada Lovelace](mention:ada) or read [the docs](https://github.com/Lurtia/Lurt).

## Checklist

- [x] Write the changelog
- [ ] Tag the release
  - [ ] Check the build

1. Install it
2. Import \`theme.css\`

> A block of code keeps its copy button, and raw <b>HTML</b> stays text.

\`\`\`ts
import { Markdown } from '@lurtia/lurt-native/markdown';
\`\`\`

| Component | Status | Since |
|:----------|:------:|------:|
| Markdown  | ready  |   2.1 |
| CodeBlock | ready  |   2.0 |

---

![A placeholder](https://picsum.photos/seed/lurt/640/360)
`;

const meta = {
  title: 'Typography/Markdown',
  component: Markdown,
  args: { children: sample, codeLineNumbers: false },
  decorators: [
    (Story) => (
      <ClipboardProvider writeText={() => {}}>
        <ScrollView contentContainerClassName="pb-10">
          <Story />
        </ScrollView>
      </ClipboardProvider>
    ),
  ],
} satisfies Meta<typeof Markdown>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

function Tickable() {
  const [text, setText] = useState('- [ ] Write\n- [ ] Review\n- [x] Plan');
  return <Markdown onTaskToggle={setText}>{text}</Markdown>;
}

export const Tasks: Story = { render: () => <Tickable /> };

/** Text that arrives piece by piece: each new block fades in. */
function Streaming() {
  const [parts, setParts] = useState(1);
  const blocks = sample.split('\n\n');
  return (
    <View className="gap-3">
      <Button variant="secondary" onPress={() => setParts((n) => (n % blocks.length) + 1)}>
        Next block
      </Button>
      <Markdown>{blocks.slice(0, parts).join('\n\n')}</Markdown>
    </View>
  );
}

export const Growing: Story = { render: () => <Streaming /> };
