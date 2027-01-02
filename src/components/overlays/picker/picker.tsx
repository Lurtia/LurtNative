import { BottomSheetTextInput } from '@gorhom/bottom-sheet';
import Search from 'lucide-react-native/icons/search';
import {
  useEffect,
  useEffectEvent,
  useMemo,
  useState,
  type ComponentRef,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from 'react';
import { AccessibilityInfo, Platform, TextInput, View } from 'react-native';
import { withUniwind } from 'uniwind';

import { AutoHeight } from '../../../lib/auto-height';
import { BottomPanel } from '../../../lib/bottom-panel';
import { cn } from '../../../lib/cn';
import { Collapse } from '../../../lib/collapse';
import { present } from '../../../lib/present';
import { useControllableState } from '../../../lib/use-controllable-state';
import { textStyles } from '../../../theme/tokens';
import { useColor } from '../../../theme/use-theme';
import { LoadingLine } from '../../forms/field/loading-line';
import { matches, toSections, type SelectOptions } from '../../forms/select/options';
import { Text } from '../../typography/text';
import { Floating } from '../popover/floating';
import type { Align, Placement } from '../popover/place';
import { afterClose } from '../shared/after-close';
import { Toggle, useDisclosure } from '../shared/toggle';
import { useSheetOnPhones } from '../sheet/sheet-on-phones';
import {
  PickerList,
  type PickerOption,
  type PickerOptions,
  type PickerSection,
} from './picker-list';

const SheetInput = withUniwind(BottomSheetTextInput) as unknown as typeof TextInput;

type Picked<Multiple extends boolean | undefined> = Multiple extends true ? string[] : string;
type Held<Multiple extends boolean | undefined> = Multiple extends true
  ? readonly string[]
  : string | null;

export interface PickerProps<Multiple extends boolean | undefined = false> {
  /** Options, or groups of options with a heading. */
  options: PickerOptions;
  /** The name of the popup, of its search field and of the list, such as `Change status`. */
  label: string;
  /**
   * The element that opens the picker, such as an `IconButton`. Leave it out to
   * open the picker with `open` alone.
   */
  trigger?: ReactElement;
  /**
   * What the popup stands by on a wide screen, where that is not the trigger:
   * such as the row an action acts on.
   * @default the trigger
   */
  anchor?: RefObject<ComponentRef<typeof View> | null>;
  /** Several options can be picked, and picking keeps the popup open. @default false */
  multiple?: Multiple;
  /** The picked value, or values with `multiple`. */
  value?: Held<Multiple>;
  /** The value picked at first. */
  defaultValue?: Held<Multiple>;
  /**
   * Called as an option is picked: with its value, or with all the picked ones.
   * With one to pick on a wide screen, once the popup has closed, so that it can
   * open a dialog.
   */
  onValueChange?: (value: Picked<Multiple>) => void;
  open?: boolean;
  /** @default false */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /**
   * Whether there is a field to search the options with. Without it a sheet is
   * only as high as its list.
   * @default true
   */
  searchable?: boolean;
  /** The text in the search field. It is empty each time the popup opens. */
  query?: string;
  /** Called with the new text. */
  onQueryChange?: (query: string) => void;
  /**
   * Whether the typed text keeps an option. By default its label or one of its
   * keywords contains the text, whatever the case and accents. Pass `null` where
   * `options` already are the results of a search, such as one on a server.
   */
  filter?: ((option: PickerOption, query: string) => boolean) | null;
  /** Results are on the way: a line runs along the search field. @default false */
  loading?: boolean;
  /** Told to screen readers when loading starts. @default 'Loading' */
  loadingLabel?: string;
  /** Shown while loading with no result to show yet. @default 'Searching…' */
  loadingMessage?: ReactNode;
  /** The placeholder of the search field. @default 'Search…' */
  searchPlaceholder?: string;
  /** Shown when the search matches nothing. @default 'No results' */
  emptyMessage?: ReactNode;
  /**
   * Tells screen readers how many options a search left.
   * @default (count) => `${count} results`, or '1 result'
   */
  resultsMessage?: (count: number) => string;
  /**
   * Offers to create what a search did not find, and is called with the text.
   * Add the new option, and pick it, yourself. Where picking closes the popup on
   * a wide screen, once it has closed.
   */
  onCreate?: (text: string) => void;
  /** The text of the create row. @default (text) => `Create “${text}”` */
  createLabel?: (text: string) => string;
  /** Why nothing can be created now: the create row shows it and does nothing. */
  createUnavailable?: string;
  /** A line under the list, such as why every option is unavailable. */
  footnote?: ReactNode;
  /**
   * The side of the trigger the popup opens on on a wide screen, the other one if
   * it does not fit there.
   * @default 'bottom'
   */
  placement?: Placement;
  /** `start` and `end` follow the writing direction. @default 'start' */
  align?: Align;
  /** Gap to the trigger. @default 8 */
  sideOffset?: number;
  /**
   * On a screen narrower than 640px, the popup comes up as a sheet from the bottom
   * edge over a dimmed page.
   * @default false, or what a `SheetOnPhonesProvider` around it says
   */
  sheetOnPhones?: boolean;
  /** Merged with the popup's classes. */
  className?: string;
}

const countResults = (count: number) => (count === 1 ? '1 result' : `${count} results`);
const creation = (text: string) => `Create “${text}”`;
const noSections: PickerSection[] = [];

/**
 * A searchable list that opens from any element: a button in a table cell, an
 * icon button, or nothing at all, with `open` and `anchor`. For a field of a form
 * use `Select`.
 */
export function Picker<Multiple extends boolean | undefined = false>({
  options,
  label,
  trigger,
  anchor,
  multiple,
  value: valueProp,
  defaultValue,
  onValueChange,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  searchable = true,
  query: queryProp,
  onQueryChange,
  filter,
  loading = false,
  loadingLabel = 'Loading',
  loadingMessage = 'Searching…',
  searchPlaceholder = 'Search…',
  emptyMessage = 'No results',
  resultsMessage = countResults,
  onCreate,
  createLabel = creation,
  createUnavailable,
  footnote,
  placement = 'bottom',
  align = 'start',
  sideOffset = 8,
  sheetOnPhones,
  className,
}: PickerProps<Multiple>) {
  const several = Boolean(multiple);
  const state = useDisclosure(openProp, defaultOpen, onOpenChange);
  const { open, setOpen } = state;
  const [query, setQuery] = useControllableState(queryProp, '', onQueryChange);
  const [value, setValue] = useControllableState<string | readonly string[] | null>(
    valueProp as string | readonly string[] | null | undefined,
    (defaultValue as string | readonly string[] | null | undefined) ?? null,
    undefined,
  );
  // Told apart from `setValue`, for it may have to wait for the popup to be gone.
  const report = onValueChange as ((next: string | readonly string[]) => void) | undefined;
  const sheet = useSheetOnPhones(sheetOnPhones, open);
  const muted = useColor('text-muted');
  const accent = useColor('accent');
  const values = useMemo(
    () => (Array.isArray(value) ? value : typeof value === 'string' ? [value] : []),
    [value],
  ) as readonly string[];

  // It opens with an empty search. Not as it closes: the list would change
  // inside the fade.
  const empty = useEffectEvent(() => {
    if (query !== '') setQuery('');
  });
  useEffect(() => {
    if (open) empty();
  }, [open]);

  const search = searchable ? query.trim() : '';
  const all = toSections(options as SelectOptions) as PickerSection[];
  const keeps = (item: PickerOption) => {
    if (search === '' || filter === null) return true;
    if (filter) return filter(item, search);
    return [item.label, ...(item.keywords ?? [])].some((text) => matches(text, search));
  };
  const found = all
    .map((section) => ({ ...section, options: section.options.filter(keeps) }))
    .filter((section) => section.options.length > 0);

  // With nothing new to show yet, the last results stay while it loads.
  const [last, setLast] = useState<PickerSection[]>(noSections);
  const signature = found
    .flatMap((section) => section.options.map((item) => item.value))
    .join('\n');
  const [lastSignature, setLastSignature] = useState('');
  if (!loading && signature !== lastSignature) {
    setLastSignature(signature);
    setLast(found);
  }
  const sections = loading && found.length === 0 ? last : found;
  const count = sections.reduce((total, section) => total + section.options.length, 0);
  const creating = onCreate !== undefined && search !== '' && !loading && count === 0;

  useEffect(() => {
    if (!open || loading || search === '') return;
    const said = count > 0 ? resultsMessage(count) : emptyMessage;
    if (typeof said === 'string') AccessibilityInfo.announceForAccessibility(said);
  }, [open, loading, search, count, resultsMessage, emptyMessage]);

  const pick = (item: PickerOption) => {
    if (several) {
      const next = values.includes(item.value)
        ? values.filter((other) => other !== item.value)
        : [...values, item.value];
      setValue(next);
      report?.(next);
      return;
    }
    setValue(item.value);
    setOpen(false);
    afterClose(!sheet, report && (() => report(item.value)));
  };
  const create = () => {
    const text = search;
    setQuery('');
    if (several) {
      onCreate?.(text);
      return;
    }
    setOpen(false);
    afterClose(!sheet, onCreate && (() => onCreate(text)));
  };

  const Input = sheet && Platform.OS !== 'web' ? SheetInput : TextInput;
  const field = (
    <View className="h-11 flex-row items-center gap-2 rounded-control bg-surface-inset ps-4 pe-3.5">
      <Search size={16} color={muted} />
      <Input
        disableFullscreenUI
        aria-label={label}
        placeholder={searchPlaceholder}
        placeholderTextColor={muted}
        selectionColor={accent}
        cursorColor={accent}
        autoCorrect={false}
        returnKeyType="search"
        value={query}
        onChangeText={setQuery}
        aria-busy={loading}
        className="h-11 min-w-0 flex-1 p-0 font-sans text-text web:outline-none"
        style={{ fontSize: textStyles['body-md'].fontSize, includeFontPadding: false }}
      />
      <LoadingLine loading={loading} label={loadingLabel} />
    </View>
  );

  const list = (
    <>
      <PickerList
        sections={sections}
        selected={values}
        multiple={several}
        message={loading ? loadingMessage : emptyMessage}
        messageKey={loading ? 'loading' : 'empty'}
        onPick={pick}
        createText={creating ? createLabel(search) : null}
        createUnavailable={createUnavailable}
        onCreate={create}
      />
      <Collapse open={present(footnote)}>
        <AutoHeight>
          <Text size="xs" tone="muted" className="px-4 pt-2 pb-1">
            {footnote}
          </Text>
        </AutoHeight>
      </Collapse>
    </>
  );

  return (
    <>
      {trigger ? <Toggle state={state} to="toggle" render={trigger} /> : null}
      {sheet ? (
        <BottomPanel
          open={open}
          onOpenChange={setOpen}
          height={searchable ? '85%' : undefined}
          header={searchable ? field : undefined}
          contentClassName={cn('px-2', className)}
        >
          <View aria-label={label} className="pt-2">
            {list}
          </View>
        </BottomPanel>
      ) : (
        <Floating
          open={open}
          onClose={() => setOpen(false)}
          anchor={anchor ?? (trigger ? state.anchorRef : undefined)}
          placement={placement}
          align={align}
          sideOffset={sideOffset}
          width={248}
          label={label}
          role="dialog"
          className={className}
          header={searchable ? <View className="p-surface pb-1">{field}</View> : undefined}
          contentClassName={cn('px-2 pb-2', !searchable && 'pt-2')}
        >
          {list}
        </Floating>
      )}
    </>
  );
}
