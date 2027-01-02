import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardTitle,
  Checkbox,
  Heading,
  IconButton,
  Select,
  Sheet,
  SheetClose,
  SheetContent,
  SheetTrigger,
  Switch,
  Text,
  TextField,
  useThemeName,
  useToastManager,
} from '@lurtia/lurt-native';
import { ArrowRight, BookOpen, Check, Mail, Moon, Plus, Search, Trash2 } from 'lucide-react-native';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Uniwind } from 'uniwind';

import { FeedbackShowcase } from './feedback-showcase';
import { OverlaysShowcase } from './overlays-showcase';
import { NavigationEntry } from './navigation';
import type { ShowcaseParams } from './params';

const fruit = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
  { value: 'cherry', label: 'Cherry' },
  { value: 'durian', label: 'Durian', disabled: true },
];

const access = [
  { value: 'view', label: 'Can view' },
  { value: 'comment', label: 'Can comment' },
  { value: 'edit', label: 'Can edit' },
];

const cities = [
  {
    label: 'Poland',
    options: ['Gdańsk', 'Kraków', 'Łódź', 'Poznań', 'Warszawa', 'Wrocław'].map((city) => ({
      value: city,
      label: city,
    })),
  },
  {
    label: 'Germany',
    options: ['Berlin', 'Hamburg', 'Köln', 'München'].map((city) => ({ value: city, label: city })),
  },
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-3">
      <Heading level="h5">{title}</Heading>
      <Card className="gap-4">{children}</Card>
    </View>
  );
}

const Row = ({ children }: { children: ReactNode }) => (
  <View className="flex-row flex-wrap items-center gap-2">{children}</View>
);

export function Showcase({
  params,
  onData,
  onStorybook,
  onRich,
  onForms,
}: {
  params: ShowcaseParams;
  onData: () => void;
  onStorybook: () => void;
  onRich: () => void;
  onForms: () => void;
}) {
  const toasts = useToastManager();
  const theme = useThemeName();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [sheet, setSheet] = useState(false);
  const [select, setSelect] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const wide = width >= 700;

  const notify = useCallback(() => {
    toasts.add({
      id: 'saved',
      type: 'success',
      title: 'Changes saved',
      description: 'Everything is up to date.',
      timeout: 0,
    });
    toasts.add({
      id: 'deleted',
      title: 'Issue deleted',
      actionProps: { children: 'Undo' },
      timeout: 0,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSheet(params.open === 'sheet');
      setSelect(params.open ?? null);
      if (params.open === 'toast') notify();
      else toasts.close();
    }, 600);
    return () => clearTimeout(timer);
    // Only when told something new.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.open, notify]);

  const typography = (
    <Section title="Typography">
      <Heading level="h1">Heading h1</Heading>
      <Heading level="h3">Heading h3</Heading>
      <Text size="lg">Body large: the quick brown fox.</Text>
      <Text size="md" tone="muted">
        Body medium, muted: zażółć gęślą jaźń.
      </Text>
      <Text size="sm" weight="semibold" tone="accent">
        Small semibold accent
      </Text>
    </Section>
  );

  const buttons = (
    <Section title="Button">
      <Row>
        <Button size="md">Primary</Button>
        <Button size="md" variant="secondary">
          Secondary
        </Button>
        <Button size="md" variant="outline">
          Outline
        </Button>
        <Button size="md" variant="ghost">
          Ghost
        </Button>
        <Button size="md" variant="soft">
          Soft
        </Button>
        <Button size="md" variant="danger">
          Danger
        </Button>
      </Row>
      <Row>
        <Button leadingIcon={<Plus />}>New</Button>
        <Button variant="outline" trailingIcon={<ArrowRight />}>
          Continue
        </Button>
        <Button
          loading={saving}
          onPress={() => {
            setSaving(true);
            setTimeout(() => setSaving(false), 2000);
          }}
        >
          Save
        </Button>
        <Button disabled>Disabled</Button>
      </Row>
      <Row>
        <IconButton aria-label="Add">
          <Plus />
        </IconButton>
        <IconButton variant="secondary" aria-label="Search">
          <Search />
        </IconButton>
        <IconButton variant="ghost-danger" aria-label="Delete">
          <Trash2 />
        </IconButton>
        <Button size="lg">Large button</Button>
      </Row>
    </Section>
  );

  const fields = (
    <Section title="TextField">
      <TextField
        size="md"
        label="Email"
        placeholder="you@example.com"
        leadingIcon={<Mail />}
        keyboardType="email-address"
        autoCapitalize="none"
        helper="We never share it"
      />
      <TextField size="md" label="Name" defaultValue="Ada" error="That name is taken" />
      <TextField size="md" label="Workspace" placeholder="Checking the name" loading />
      <TextField size="md" label="Disabled" defaultValue="Cannot change" disabled />
    </Section>
  );

  const selects = (
    <Section title="Select">
      <Select
        size="md"
        label="Fruit"
        options={fruit}
        defaultValue="banana"
        open={select === 'select'}
        onOpenChange={(open) => setSelect(open ? 'select' : null)}
      />
      <Select
        size="md"
        label="City"
        options={cities}
        searchable
        open={select === 'search'}
        onOpenChange={(open) => setSelect(open ? 'search' : null)}
      />
      <Select
        size="md"
        label="Fruit basket"
        options={fruit}
        multiple
        defaultValue={['apple', 'cherry']}
        open={select === 'multiple'}
        onOpenChange={(open) => setSelect(open ? 'multiple' : null)}
      />
      <Select size="md" label="From the bottom edge" options={fruit} sheetOnPhones />
    </Section>
  );

  const choices = (
    <Section title="Checkbox and Switch">
      <Checkbox size="md" label="Remember me" defaultChecked />
      <Checkbox size="md" label="Newsletter" description="One letter a month" />
      <Checkbox size="md" label="Some of them" indeterminate />
      <Switch size="md" label="Notifications" defaultChecked />
      <Switch size="md" label="Sounds" description="A sound for every message" />
      <Switch size="md" label="Disabled" disabled />
    </Section>
  );

  const badges = (
    <Section title="Badge">
      {(['soft', 'solid', 'outline'] as const).map((variant) => (
        <Row key={variant}>
          {(['neutral', 'accent', 'success', 'warning', 'danger', 'info'] as const).map((tone) => (
            <Badge key={tone} variant={variant} tone={tone}>
              {tone}
            </Badge>
          ))}
        </Row>
      ))}
      <Row>
        <Badge tone="success" dot>
          Online
        </Badge>
        <Badge tone="success">
          <Check />
          Paid
        </Badge>
      </Row>
    </Section>
  );

  const cards = (
    <View className="gap-3">
      <Heading level="h5">Card</Heading>
      {(['elevated', 'soft', 'outlined', 'flat'] as const).map((variant) => (
        <Card key={variant} variant={variant} interactive={variant === 'elevated'}>
          <CardTitle>{variant}</CardTitle>
          <CardDescription>
            {variant === 'elevated' ? 'The whole card is one button.' : 'A surface for content.'}
          </CardDescription>
        </Card>
      ))}
    </View>
  );

  const overlays = (
    <Section title="Sheet and Toast">
      <Row>
        <Sheet open={sheet} onOpenChange={setSheet}>
          <SheetTrigger render={<Button size="md" />}>Open sheet</SheetTrigger>
          <SheetContent
            title="Share the report"
            description="Everyone with the link can read it."
            footer={
              <>
                <SheetClose render={<Button size="md" variant="secondary" />}>Cancel</SheetClose>
                <SheetClose render={<Button size="md" />}>Share</SheetClose>
              </>
            }
          >
            <View className="gap-3 pt-1">
              <TextField size="md" label="Email" placeholder="you@example.com" />
              <Select size="md" label="Access" options={access} defaultValue="view" />
              <Checkbox size="md" label="Let them comment" defaultChecked />
            </View>
          </SheetContent>
        </Sheet>
        <Button size="md" variant="secondary" onPress={notify}>
          Show toasts
        </Button>
        <Button
          size="md"
          variant="ghost"
          onPress={() =>
            void toasts.promise(new Promise((done) => setTimeout(done, 2000)), {
              loading: { title: 'Uploading' },
              success: { title: 'Upload finished' },
              error: { title: 'Upload failed' },
            })
          }
        >
          Promise
        </Button>
      </Row>
    </Section>
  );

  const sections = {
    typography,
    buttons,
    fields,
    choices,
    select: selects,
    badges,
    cards,
    overlays,
    dialogs: <OverlaysShowcase open={params.open} />,
    feedback: <FeedbackShowcase open={params.open} />,
  };
  type Name = keyof typeof sections;
  // A tablet has room for two columns.
  const layout: Name[][] = wide
    ? [
        ['typography', 'buttons', 'overlays', 'select', 'badges', 'dialogs'],
        ['fields', 'choices', 'cards', 'feedback'],
      ]
    : [
        [
          'typography',
          'buttons',
          'fields',
          'choices',
          'select',
          'badges',
          'cards',
          'overlays',
          'dialogs',
          'feedback',
        ],
      ];
  // `section=buttons,fields` shows only those, for a picture of them.
  const only = params.section?.split(',').filter((name): name is Name => name in sections);
  // The chosen ones are dealt over the same number of columns.
  const columns = only
    ? layout.map((_, column) => only.filter((_, index) => index % layout.length === column))
    : layout;

  return (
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
      <View className="w-full max-w-5xl gap-6 self-center">
        <View className="flex-row flex-wrap items-center justify-between gap-3">
          <View>
            <Heading level="h2">Lurt Native</Heading>
            <Text size="md" tone="muted">
              Components for iOS and Android
            </Text>
          </View>
          <Row>
            <IconButton
              variant={theme === 'dark' ? 'soft' : 'ghost-neutral'}
              aria-label="Dark mode"
              aria-pressed={theme === 'dark'}
              onPress={() => Uniwind.setTheme(theme === 'dark' ? 'light' : 'dark')}
            >
              <Moon />
            </IconButton>
            <Button variant="secondary" onPress={onRich}>
              Rich content
            </Button>
            <Button variant="secondary" onPress={onData}>
              Data
            </Button>
            <Button variant="secondary" onPress={onForms}>
              Forms
            </Button>
            <Button variant="secondary" leadingIcon={<BookOpen />} onPress={onStorybook}>
              Storybook
            </Button>
          </Row>
        </View>
        <View className={wide ? 'flex-row items-start gap-6' : 'gap-6'}>
          {columns.map((column, index) => (
            <View key={index} className={wide ? 'flex-1 gap-6' : 'gap-6'}>
              {column.map((name) => (
                <View key={name}>{sections[name]}</View>
              ))}
            </View>
          ))}
        </View>
        <NavigationEntry />
      </View>
    </ScrollView>
  );
}
