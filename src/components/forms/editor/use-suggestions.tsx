// What the list of `@`, `/` or a character of the caller's holds. The editor
// finds the trigger in its text; this says what to offer for it.

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';

import { Text } from '../../typography/text';
import type { MenuCommand } from './commands';
import type { EditorLabels } from './labels';
import { matchCommands, matchMentions } from './match';
import type { Suggestion, SuggestionMenuProps } from './suggestion-menu';
import type { Trigger } from './triggers';
import type { EditorMention, EditorSuggestion, EditorTrigger } from './types';

/** The most people the list shows at once, when it filters them itself. */
const MENTIONS_MAX = 8;

/** The most rows of a caller's array the list shows at once. */
const MATCHES_MAX = 50;

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join('')
    .toUpperCase();

/** Stands in for `Avatar` until it is in the library. */
function Initials({ name }: { name: string }) {
  return (
    <View className="size-6 items-center justify-center rounded-full bg-accent-soft">
      <Text size="2xs" weight="semibold" tone="accent">
        {initials(name)}
      </Text>
    </View>
  );
}

export interface SuggestionsOptions {
  /** What is typed, or `null` with no list asked for. */
  trigger: Trigger | null;
  mentions: readonly EditorMention[];
  filterMentions: boolean;
  onMentionQueryChange: ((query: string | null) => void) | undefined;
  mentionsLoading: boolean;
  commands: readonly MenuCommand[];
  /** The lists of the caller. */
  triggers?: readonly EditorTrigger[] | undefined;
  labels: EditorLabels;
  onPickMention: (mention: EditorMention, trigger: Trigger) => void;
  onPickCommand: (command: MenuCommand, trigger: Trigger) => void;
  onPickSuggestion?: (suggestion: EditorSuggestion, trigger: Trigger) => void;
}

const noRows: readonly EditorSuggestion[] = [];

/**
 * Asks the function of a list for the rows of `query`. The rows of the last
 * answer stay until the next one, so the list does not flicker while typing.
 */
function useSearch(
  source: EditorTrigger['items'] | undefined,
  place: string | undefined,
  query: string,
) {
  const [answer, setAnswer] = useState<{ place: string; rows: readonly EditorSuggestion[] }>();
  // Read when asked: an array of triggers is often new with every render.
  const latest = useRef(source);
  useLayoutEffect(() => {
    latest.current = source;
  });
  const asks = typeof source === 'function' ? place : undefined;

  useEffect(() => {
    const search = latest.current;
    if (asks === undefined || typeof search !== 'function') return;
    const controller = new AbortController();
    const settle = (rows: readonly EditorSuggestion[]) => {
      if (!controller.signal.aborted) setAnswer({ place: asks, rows });
    };
    new Promise<readonly EditorSuggestion[]>((resolve) =>
      resolve(search(query, { signal: controller.signal })),
    ).then(settle, () => settle(noRows));
    return () => controller.abort();
  }, [asks, query]);

  const current = asks !== undefined && answer?.place === asks ? answer : undefined;
  return { rows: current?.rows ?? noRows, loading: asks !== undefined && !current };
}

export function useSuggestions({
  trigger,
  mentions,
  filterMentions,
  onMentionQueryChange,
  mentionsLoading,
  commands,
  triggers,
  labels,
  onPickMention,
  onPickCommand,
  onPickSuggestion,
}: SuggestionsOptions): { menu: SuggestionMenuProps } {
  const kind = trigger?.kind;
  const query = trigger?.query ?? '';
  const custom =
    kind === 'custom'
      ? triggers?.find((other) => other.character === trigger?.character)
      : undefined;

  // Closing hides the list of one `@` or `/`, until another is typed.
  const [dismissed, setDismissed] = useState<string>();
  const place = trigger ? `${trigger.kind}${trigger.character ?? ''}:${trigger.start}` : undefined;
  if (dismissed !== undefined && dismissed !== place) setDismissed(undefined);

  const search = useSearch(custom?.items, dismissed === place ? undefined : place, query);
  const loading = kind === 'mention' ? mentionsLoading : search.loading;

  const people = useMemo(
    () =>
      kind !== 'mention'
        ? []
        : filterMentions
          ? matchMentions(mentions, query).slice(0, MENTIONS_MAX)
          : [...mentions],
    [kind, mentions, query, filterMentions],
  );
  const found = useMemo(
    () => (kind === 'command' ? matchCommands(commands, query) : []),
    [kind, commands, query],
  );
  const rows =
    !custom || typeof custom.items === 'function'
      ? search.rows
      : matchCommands(custom.items, query).slice(0, MATCHES_MAX);
  const items: Suggestion[] =
    kind === 'mention'
      ? people.map((mention) => ({
          key: mention.id,
          label: mention.label,
          description: mention.description,
          icon: mention.icon ?? <Initials name={mention.label} />,
        }))
      : kind === 'custom'
        ? rows.map((row) => ({
            key: row.id,
            label: row.label,
            description: row.description,
            hint: row.hint,
            icon: row.icon,
          }))
        : found.map((command) => ({
            key: command.id,
            label: command.label,
            hint: command.hint,
            icon: command.icon,
          }));

  const open = Boolean(trigger) && dismissed !== place && (items.length > 0 || loading);

  // Kept while the list fades: its heading does not change on the way out.
  const [label, setLabel] = useState(labels.commands);
  const current = kind === 'mention' ? labels.people : (custom?.label ?? labels.commands);
  if (open && label !== current) setLabel(current);

  const report = useRef(onMentionQueryChange);
  useLayoutEffect(() => {
    report.current = onMentionQueryChange;
  });
  const asking = kind === 'mention' && dismissed !== place ? query : null;
  const reported = useRef<string | null>(null);
  useEffect(() => {
    if (reported.current === asking) return;
    reported.current = asking;
    report.current?.(asking);
  }, [asking]);

  const pick = (key: string) => {
    if (!trigger) return;
    if (trigger.kind === 'mention') {
      const mention = people.find((entry) => entry.id === key);
      if (mention) onPickMention(mention, trigger);
    } else if (trigger.kind === 'custom') {
      const row = rows.find((entry) => entry.id === key);
      if (row) onPickSuggestion?.(row, trigger);
    } else {
      const command = found.find((entry) => entry.id === key);
      if (command) onPickCommand(command, trigger);
    }
  };

  return {
    menu: {
      open,
      items,
      loading,
      loadingLabel: labels.searching,
      closeLabel: labels.closeSuggestions,
      label,
      announcement: !open ? '' : loading ? labels.searching : labels.suggestions(items.length),
      onPick: pick,
      onClose: () => setDismissed(place),
    },
  };
}
