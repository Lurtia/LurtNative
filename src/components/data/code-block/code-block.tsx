import Check from 'lucide-react-native/icons/check';
import Copy from 'lucide-react-native/icons/copy';
import FileText from 'lucide-react-native/icons/file-text';
import X from 'lucide-react-native/icons/x';
import { useEffect, useRef, useState, type ReactNode, type ComponentRef, type Ref } from 'react';
import { ScrollView, Text as NativeText, View, type ViewProps } from 'react-native';

import { AnimatedView } from '../../../lib/animated';
import { AutoHeight } from '../../../lib/auto-height';
import { useWriteText, type WriteText } from '../../../lib/clipboard';
import { cn } from '../../../lib/cn';
import { renderIcon } from '../../../lib/icon';
import { fade, usePresenceMotion } from '../../../lib/motion';
import { useAnnouncement } from '../../../lib/use-announcement';
import { useControllableState } from '../../../lib/use-controllable-state';
import { durations, textStyles } from '../../../theme/tokens';
import { useColor } from '../../../theme/use-theme';
import { Swap } from '../../forms/button/button-slot';
import { IconButton } from '../../forms/button/icon-button';
import { Tab, Tabs, TabsList } from '../../navigation/tabs';
import { Text } from '../../typography/text';
import { highlight, type TokenKind } from './highlight';

/** The Figma `Type` of a code block. */
export type CodeBlockVariant = 'file' | 'tabs' | 'command';

/** One of the alternatives of a tabbed block, such as a package manager. */
export interface CodeBlockTab {
  /** Tells the tab from the others. */
  value: string;
  /** Shown on the tab. */
  label: ReactNode;
  /** Shown while the tab is selected, and what the copy button copies. */
  code: string;
  /** The language of this tab, when it is not that of the block. */
  language?: string;
}

/** Besides these, takes every prop of a `View`, which is the card. */
export interface CodeBlockProps extends Omit<ViewProps, 'children'> {
  className?: string;
  /** The code, shown and copied as it is. */
  code?: string;
  /**
   * What the code is written in, such as `tsx` or `bash`, which colors it. A
   * language it does not know is shown plain.
   * @default 'bash' for `type="command"`
   */
  language?: string;
  /** The file name or another title above the code. Without it the language is named. */
  title?: ReactNode;
  /** The icon beside the title. */
  icon?: ReactNode;
  /**
   * `file` has a title over the code, `tabs` offers the alternatives of `tabs`,
   * `command` is one line with no title.
   * @default 'tabs' when `tabs` is given, else 'file'
   */
  variant?: CodeBlockVariant;
  /** The alternatives of a `tabs` block. */
  tabs?: readonly CodeBlockTab[];
  /** The selected tab. */
  value?: string;
  /** The tab selected at first. @default the first one */
  defaultValue?: string;
  /** Called with the tab as it is picked. */
  onValueChange?: (value: string) => void;
  /** Names the list of tabs. @default 'Variants' */
  tabsLabel?: string;
  /** Numbers the lines. @default true for `type="file"` */
  lineNumbers?: boolean;
  /**
   * Offers the copy button. It also needs something to write with: `writeText`,
   * or a `ClipboardProvider` around the block. @default true
   */
  copyable?: boolean;
  /** Puts text on the clipboard. @default that of the `ClipboardProvider` */
  writeText?: WriteText;
  /** Called with what was copied. */
  onCopy?: (code: string) => void;
  /** Names the copy button. @default 'Copy code' */
  copyLabel?: string;
  /** Shown and announced after copying. @default 'Copied' */
  copiedLabel?: string;
  /** Shown and announced when the clipboard refuses. @default 'Could not copy' */
  copyFailedLabel?: string;
  /** Names the code for a screen reader. @default 'Code' */
  codeLabel?: string;
  ref?: Ref<ComponentRef<typeof View>>;
}

const colors: Record<TokenKind, string> = {
  comment: 'text-text-muted',
  string: 'text-success',
  number: 'text-info',
  keyword: 'text-accent',
  added: 'text-success',
  removed: 'text-danger',
};

/** How long "Copied" stays. */
const COPIED_MS = 2000;
const swap = fade('quick', 'fast');
// The new code waits for the old to fade: two texts in one place cannot be read.
const arrive = fade('quick', 'fast').entering.delay(durations.fast);
const lineStyle = {
  fontSize: textStyles['code-sm'].fontSize,
  lineHeight: 22,
  includeFontPadding: false,
  writingDirection: 'ltr',
} as const;

/** The code itself. It scrolls sideways, and its height follows what it holds. */
function Code({
  code,
  language,
  lineNumbers,
  label,
  bare = false,
}: {
  code: string;
  language: string | undefined;
  lineNumbers: boolean;
  label: string;
  /** Without the filled box around it, as a command is drawn. */
  bare?: boolean;
}) {
  const tokens = language ? highlight(code, language) : null;
  // A newline at the end would draw as nothing but still count as a line.
  const shown = code.replace(/\n$/, '');
  const lines = shown.split('\n').length;

  return (
    <ScrollView
      horizontal
      nestedScrollEnabled
      keyboardShouldPersistTaps="handled"
      // Code reads from the left in any language around it.
      style={{ flexGrow: 0, direction: 'ltr' }}
      contentContainerClassName={cn(bare ? 'py-1 ps-3 pe-2' : 'p-3.5')}
    >
      {lineNumbers ? (
        <NativeText
          aria-hidden
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          allowFontScaling={false}
          className="w-7 font-mono text-text-muted"
          style={[lineStyle, { fontSize: textStyles['code-xs'].fontSize }]}
        >
          {Array.from({ length: lines }, (_, index) => index + 1).join('\n')}
        </NativeText>
      ) : null}
      <NativeText
        selectable
        accessibilityLabel={`${label}: ${shown}`}
        // The line numbers beside it must keep step with its lines.
        allowFontScaling={false}
        className="font-mono text-text"
        style={lineStyle}
      >
        {tokens
          ? tokens.map((token, index) => {
              // The newline at the very end is left out here too.
              const text = index === tokens.length - 1 ? token.text.replace(/\n$/, '') : token.text;
              return token.kind ? (
                <NativeText
                  key={index}
                  testID={`token-${token.kind}`}
                  className={colors[token.kind]}
                >
                  {text}
                </NativeText>
              ) : (
                text
              );
            })
          : shown}
      </NativeText>
    </ScrollView>
  );
}

/** The icon of the copy button, which turns into a tick once the code is copied. */
function CopyIcon({ done, size = 16, color }: { done: boolean; size?: number; color?: string }) {
  return (
    <View style={{ width: size, height: size }}>
      <Swap shown={!done} size={size}>
        <Copy size={size} color={color} />
      </Swap>
      <Swap shown={done} size={size}>
        <Check size={size} color={color} />
      </Swap>
    </View>
  );
}

/** "Copied", or that it did not work, floating by the button for a moment. */
function Notice({
  failed,
  label,
  below,
}: {
  failed: boolean;
  label: string;
  /** Under the card, where it is too low to hold the notice. */
  below: boolean;
}) {
  const color = useColor('bg');
  const motion = usePresenceMotion({ translateY: -4, enter: 'quick', exit: 'fast' });
  return (
    <AnimatedView
      pointerEvents="none"
      entering={motion.entering}
      exiting={motion.exiting}
      className={cn(
        'absolute end-2 z-10 min-h-9 flex-row items-center gap-2 rounded-control bg-text ps-3.5 pe-4 shadow-float-label',
        below ? 'top-full mt-1' : 'top-12',
      )}
    >
      {renderIcon(failed ? <X /> : <Check />, { size: 14, color })}
      <Text size="sm" weight="semibold" className="text-bg">
        {label}
      </Text>
    </AnimatedView>
  );
}

/**
 * Code or a command in a card, with a button that copies it. A `file` block has
 * a title over the code, `tabs` offers alternatives such as package managers,
 * and a `command` is a single line.
 */
export function CodeBlock({
  code = '',
  language,
  title,
  icon,
  variant: typeProp,
  tabs,
  value: valueProp,
  defaultValue,
  onValueChange,
  tabsLabel = 'Variants',
  lineNumbers,
  copyable = true,
  writeText: writeProp,
  onCopy,
  copyLabel = 'Copy code',
  copiedLabel = 'Copied',
  copyFailedLabel = 'Could not copy',
  codeLabel = 'Code',
  className,
  ...props
}: CodeBlockProps) {
  const type = typeProp ?? (tabs ? 'tabs' : 'file');
  const [value, setValue] = useControllableState<string | undefined>(
    valueProp,
    defaultValue ?? tabs?.[0]?.value,
    onValueChange as ((value: string | undefined) => void) | undefined,
  );
  const active = type === 'tabs' ? (tabs?.find((tab) => tab.value === value) ?? tabs?.[0]) : null;
  const shown = active ? active.code : code;
  const numbered = lineNumbers ?? type === 'file';
  // The code a block opens with is just there; another tab's fades in.
  const [first] = useState(active?.value);
  const [switched, setSwitched] = useState(false);
  if (!switched && active?.value !== first) setSwitched(true);

  const writeText = useWriteText(writeProp);
  const muted = useColor('text-muted');
  const [result, setResult] = useState({ copied: true, on: false });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const report = (copied: boolean) => {
    clearTimeout(timer.current);
    setResult({ copied, on: true });
    timer.current = setTimeout(() => setResult({ copied, on: false }), COPIED_MS);
  };
  const notice = result.copied ? copiedLabel : copyFailedLabel;
  useAnnouncement(result.on, notice);
  const copy = async () => {
    try {
      await writeText?.(shown);
    } catch {
      return report(false);
    }
    report(true);
    onCopy?.(shown);
  };

  const button =
    copyable && writeText ? (
      <IconButton variant="ghost-neutral" aria-label={copyLabel} onPress={() => void copy()}>
        <CopyIcon done={result.on && result.copied} />
      </IconButton>
    ) : null;

  return (
    <View
      {...props}
      className={cn(
        'w-full min-w-0 gap-2 rounded-xl bg-surface-raised p-2 shadow-soft-4',
        className,
      )}
    >
      {type === 'tabs' && active && tabs ? (
        <>
          <View className="min-h-8 flex-row items-center gap-2 ps-2">
            <Tabs
              variant="pill"
              value={active.value}
              onValueChange={setValue}
              className="min-w-0 flex-1"
            >
              <TabsList aria-label={tabsLabel} className="bg-row">
                {tabs.map((tab) => (
                  <Tab
                    key={tab.value}
                    value={tab.value}
                    hitSlop={{ top: 8, bottom: 8 }}
                    className="min-h-7 px-3"
                  >
                    {tab.label}
                  </Tab>
                ))}
              </TabsList>
            </Tabs>
            {button}
          </View>
          <View className="overflow-hidden rounded-lg bg-row">
            <AutoHeight>
              <AnimatedView
                key={active.value}
                entering={switched ? arrive : undefined}
                exiting={swap.exiting}
              >
                <Code
                  code={active.code}
                  language={active.language ?? language}
                  lineNumbers={numbered}
                  label={codeLabel}
                />
              </AnimatedView>
            </AutoHeight>
          </View>
        </>
      ) : type === 'command' ? (
        <View className="flex-row items-center gap-2">
          <View className="min-w-0 flex-1">
            <Code
              code={code}
              language={language ?? 'bash'}
              lineNumbers={false}
              label={codeLabel}
              bare
            />
          </View>
          {button}
        </View>
      ) : (
        <>
          <View className="min-h-8 flex-row items-center gap-2 ps-2">
            {title !== undefined ? (
              <View aria-hidden>
                {renderIcon(icon ?? <FileText />, { size: 16, color: muted })}
              </View>
            ) : null}
            <Text
              size="sm"
              weight="semibold"
              tone={title === undefined ? 'muted' : 'default'}
              numberOfLines={1}
              className="min-w-0 flex-1"
            >
              {title ?? language}
            </Text>
            {button}
          </View>
          <View className="overflow-hidden rounded-lg bg-row">
            <AutoHeight>
              <Code code={code} language={language} lineNumbers={numbered} label={codeLabel} />
            </AutoHeight>
          </View>
        </>
      )}
      {result.on ? (
        <Notice failed={!result.copied} label={notice} below={type === 'command'} />
      ) : null}
    </View>
  );
}
