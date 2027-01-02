import type { Meta, StoryObj } from '@storybook/react-native';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { ClipboardProvider } from '../../../lib/clipboard';
import { Button } from '../../forms/button';
import { Text } from '../../typography/text';
import { CodeBlock } from './code-block';

const snippet = `import { Button } from '@lurtia/lurt-native';

export function Save() {
  // Sends the form.
  return <Button variant="primary">Save 1 change</Button>;
}
`;
const install = [
  { value: 'pnpm', label: 'pnpm', code: 'pnpm add @lurtia/lurt-native' },
  { value: 'npm', label: 'npm', code: 'npm install @lurtia/lurt-native' },
  { value: 'yarn', label: 'yarn', code: 'yarn add @lurtia/lurt-native' },
];
const diff = `  const size = 'sm';
-const variant = 'soft';
+const variant = 'primary';
`;

const meta = {
  title: 'Data/CodeBlock',
  component: CodeBlock,
  args: { code: snippet, language: 'tsx', title: 'save.tsx' },
  decorators: [
    (Story) => (
      // Stands in for the clipboard of an app.
      <ClipboardProvider writeText={() => {}}>
        <Story />
      </ClipboardProvider>
    ),
  ],
} satisfies Meta<typeof CodeBlock>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => (
    <ScrollView contentContainerClassName="gap-5 pb-10">
      <CodeBlock title="save.tsx" language="tsx" code={snippet} />
      <CodeBlock tabs={install} language="bash" />
      <CodeBlock variant="command" code="pnpm dlx expo install expo-clipboard --fix" />
      <CodeBlock language="diff" code={diff} />
      <CodeBlock code="Plain text, in no language." copyable={false} />
    </ScrollView>
  ),
};

/** The card follows the height of its code. */
function Growing() {
  const [lines, setLines] = useState(2);
  return (
    <View className="gap-3">
      <View className="flex-row gap-2">
        <Button variant="secondary" onPress={() => setLines(lines + 2)}>
          More
        </Button>
        <Button variant="secondary" onPress={() => setLines(Math.max(1, lines - 2))}>
          Less
        </Button>
      </View>
      <CodeBlock
        title="list.ts"
        language="ts"
        code={Array.from({ length: lines }, (_, i) => `const line${i} = ${i};`).join('\n')}
      />
      <Text size="sm" tone="muted">
        {lines} lines
      </Text>
    </View>
  );
}

export const ChangingCode: Story = { render: () => <Growing /> };
