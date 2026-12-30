import { JetBrainsMono_400Regular } from '@expo-google-fonts/jetbrains-mono';
import {
  BarChart,
  Button,
  Card,
  ChatComposer,
  ClipboardProvider,
  CodeBlock,
  EmojiPicker,
  fade,
  Heading,
  IconButton,
  layout,
  LineChart,
  MarkdownEditor,
  ScatterChart,
  Sheet,
  SheetContent,
  SheetTrigger,
  Text,
  type EditorUpload,
  type PickFiles,
} from '@lurtia/lurt-native';
import { Markdown } from '@lurtia/lurt-native/markdown';
import { RichTextEditor } from '@lurtia/lurt-native/rich-text-editor';
import { isRunningInExpoGo } from 'expo';
import * as Clipboard from 'expo-clipboard';
import * as DocumentPicker from 'expo-document-picker';
import { useFonts } from 'expo-font';
import { ChevronLeft } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const revenue = [
  { label: 'Jan', values: { web: 42, mobile: 24 } },
  { label: 'Feb', values: { web: 55, mobile: 31 } },
  { label: 'Mar', values: { web: 38, mobile: 45 } },
  { label: 'Apr', values: { web: 67, mobile: 52 } },
  { label: 'May', values: { web: 61, mobile: 58 } },
];
const later = revenue.map(({ label, values }, index) => ({
  label,
  values: { web: values.web + ((index * 17) % 29) - 14, mobile: values.mobile + index * 3 },
}));
const channels = [
  { key: 'web', name: 'Web' },
  { key: 'mobile', name: 'Mobile' },
];
const points = Array.from({ length: 24 }, (_, index) => ({
  key: `ISS-${index}`,
  label: `ISS-${100 + index}`,
  x: (index * 37) % 31,
  y: ((index * 13) % 17) + 1,
  series: index % 3 ? 'feature' : 'bug',
}));
const kinds = [
  { key: 'feature', name: 'Feature' },
  { key: 'bug', name: 'Bug' },
];
const people = [
  { id: 'ada', label: 'Ada Lovelace', description: 'ada@acme.dev' },
  { id: 'grace', label: 'Grace Hopper', description: 'grace@acme.dev' },
  { id: 'lukasz', label: 'Łukasz Żak', description: 'lukasz@acme.dev' },
];
const code = `import { Button } from '@lurtia/lurt-native';

export function Save({ busy }: { busy: boolean }) {
  // Keeps the width while it loads.
  return <Button loading={busy}>Save</Button>;
}`;
const notes = `## Release notes

Ask [@Ada Lovelace](mention:ada) about **the release**, then read [the plan](https://example.com).

- [x] Write the notes
- [ ] Tag it

> Ship small, ship often.

| Platform | Build |
| --- | ---: |
| iOS | 41 |
| Android | 38 |

\`\`\`bash
pnpm add @lurtia/lurt-native
\`\`\`
`;
const rich = `## Plan

Ask [@Ada Lovelace](mention:ada) about **the release**, *today*.

- [x] Write the notes
- [ ] Tag it

> Ship small.`;

const pickFiles: PickFiles = async ({ accept, multiple }) => {
  const types = accept?.split(',').filter((type) => type.includes('/'));
  const picked = await DocumentPicker.getDocumentAsync({
    multiple,
    type: types?.length ? types : '*/*',
  });
  return (picked.assets ?? []).map(({ name, uri, mimeType, size }) => ({
    name,
    uri,
    type: mimeType,
    size,
  }));
};

/** Stands in for a server: the file stays where it is, after a while. */
const upload: EditorUpload = (file, { signal, onProgress }) =>
  new Promise((resolve, reject) => {
    let percent = 0;
    const timer = setInterval(() => {
      percent += 10;
      onProgress(percent);
      if (percent < 100) return;
      clearInterval(timer);
      resolve({ url: file.uri });
    }, 200);
    signal.addEventListener('abort', () => {
      clearInterval(timer);
      reject(new Error('aborted'));
    });
  });

function Charts() {
  const [changed, setChanged] = useState(false);
  const [stacked, setStacked] = useState(false);
  const data = changed ? later : revenue;
  return (
    <View className="gap-4">
      <View className="flex-row flex-wrap gap-2">
        <Button size="md" variant="secondary" onPress={() => setChanged(!changed)}>
          Change data
        </Button>
        <Button size="md" variant="secondary" onPress={() => setStacked(!stacked)}>
          {stacked ? 'Side by side' : 'Stacked'}
        </Button>
      </View>
      <BarChart aria-label="Revenue by month" data={data} series={channels} stacked={stacked} />
      <LineChart
        aria-label="Visits by month"
        data={data}
        series={[{ ...channels[0]!, area: true }, channels[1]!]}
      />
      <ScatterChart aria-label="Cycle time" points={points} series={kinds} />
    </View>
  );
}

function Emoji() {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState('👋');
  return (
    <View className="gap-4">
      <View className="flex-row items-center gap-3">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger render={<Button size="md" />}>Pick in a sheet</SheetTrigger>
          <SheetContent title="Pick an emoji">
            <EmojiPicker
              className="w-full"
              onSelect={(emoji) => {
                setPicked(emoji);
                setOpen(false);
              }}
            />
          </SheetContent>
        </Sheet>
        <Text size="lg">{picked}</Text>
      </View>
      <EmojiPicker onSelect={setPicked} />
    </View>
  );
}

const message = fade();

function Composer() {
  const [sent, setSent] = useState<string[]>([]);
  return (
    <View className="gap-2">
      {/* A height of its own, so that a sent message does not push the composer down. */}
      <View className="h-48 justify-end gap-2 overflow-hidden">
        {sent.map((text, index) => (
          <Animated.View key={index} entering={message.entering} layout={layout()}>
            <View className="self-end rounded-lg bg-accent-soft px-3 py-2">
              <Text size="md">{text}</Text>
            </View>
          </Animated.View>
        ))}
      </View>
      <ChatComposer
        placeholder="Message"
        onPickFiles={pickFiles}
        onSend={({ text, attachments }) =>
          new Promise<void>((done) =>
            setTimeout(() => {
              setSent((all) => [...all, text || attachments.map(({ name }) => name).join(', ')]);
              done();
            }, 900),
          )
        }
      />
    </View>
  );
}

const managers = ['npm', 'pnpm', 'yarn'].map((name) => ({
  value: name,
  label: name,
  code: `${name} add @lurtia/lurt-native`,
}));

function Code() {
  return (
    <View className="gap-4">
      <CodeBlock code={code} language="tsx" title="save.tsx" />
      <CodeBlock tabs={managers} language="bash" tabsLabel="Package manager" />
      <CodeBlock code="npx expo run:ios" type="command" />
    </View>
  );
}

function Rendered() {
  const [source, setSource] = useState(notes);
  return <Markdown onTaskToggle={setSource}>{source}</Markdown>;
}

function Source() {
  return (
    <MarkdownEditor
      label="Description"
      helper="Markdown is kept as typed."
      placeholder="Write, or type / for commands"
      defaultValue={notes.split('\n\n').slice(0, 3).join('\n\n')}
      mentions={people}
      onUpload={upload}
      onPickFiles={pickFiles}
      renderPreview={(value) => <Markdown>{value}</Markdown>}
    />
  );
}

function Rich() {
  const [value, setValue] = useState(rich);
  if (isRunningInExpoGo()) {
    return (
      <Text size="md" tone="muted">
        RichTextEditor draws with a native view of its own, which Expo Go does not have. Run the
        example with `expo run:ios` or `expo run:android`.
      </Text>
    );
  }
  return (
    <View className="gap-3">
      <RichTextEditor
        label="Notes"
        helper="Kept as Markdown."
        placeholder="Write something"
        value={value}
        onValueChange={setValue}
        mentions={people}
        onUpload={upload}
        onPickFiles={pickFiles}
      />
      <Text size="xs" tone="muted">
        {value}
      </Text>
    </View>
  );
}

const sections: Record<string, [title: string, content: () => ReactNode]> = {
  chart: ['Charts', Charts],
  emoji: ['EmojiPicker', Emoji],
  composer: ['ChatComposer', Composer],
  code: ['CodeBlock', Code],
  markdown: ['Markdown', Rendered],
  'markdown-editor': ['MarkdownEditor', Source],
  'rich-text': ['RichTextEditor', Rich],
};

/** The components for rich content, each in a card of its own. */
export function RichScreen({
  section,
  onClose,
}: {
  /** Shows only these, `chart,code`, for a picture of them. */
  section?: string | undefined;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [fontsLoaded] = useFonts({ 'JetBrainsMono-Regular': JetBrainsMono_400Regular });
  const only = section?.split(',').filter((name) => name in sections);
  const shown = only?.length ? only : Object.keys(sections);
  if (!fontsLoaded) return null;
  return (
    <ClipboardProvider writeText={Clipboard.setStringAsync}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={{
          paddingTop: insets.top + 16,
          paddingBottom: insets.bottom + 32,
          paddingLeft: insets.left + 16,
          paddingRight: insets.right + 16,
        }}
      >
        <View className="w-full max-w-3xl gap-6 self-center">
          <View className="flex-row items-center gap-2">
            <IconButton variant="ghost-neutral" aria-label="Back" onPress={onClose}>
              <ChevronLeft />
            </IconButton>
            <Heading level="h3">Rich content</Heading>
          </View>
          {shown.map((name) => {
            const [title, Content] = sections[name]!;
            return (
              <View key={name} className="gap-3">
                <Heading level="h5">{title}</Heading>
                <Card className="gap-4">
                  <Content />
                </Card>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </ClipboardProvider>
  );
}
