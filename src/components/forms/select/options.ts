import type { ReactNode } from 'react';

export interface SelectOption {
  /** What `onValueChange` gets. Unique among the options. */
  value: string;
  /** The text of the option, which the search looks through. */
  label: string;
  /**
   * Shown before the label, in the list and in the field: a 16px icon or a
   * `Badge`. It is decorative: screen readers hear the label alone.
   */
  leading?: ReactNode;
  /** Shown, but not to be picked. @default false */
  disabled?: boolean;
}

export interface SelectOptionGroup {
  /** The heading above these options. */
  label: string;
  /** A group without any is left out. */
  options: readonly SelectOption[];
}

/** Single options, groups of them, or both. */
export type SelectOptions = ReadonlyArray<SelectOption | SelectOptionGroup>;

export interface Section {
  label: string | undefined;
  options: SelectOption[];
}

/** Options that follow each other without a group share a section without a heading. */
export function toSections(options: SelectOptions): Section[] {
  const sections: Section[] = [];
  for (const entry of options) {
    if ('options' in entry) {
      sections.push({ label: entry.label, options: [...entry.options] });
      continue;
    }
    const last = sections.at(-1);
    if (last && last.label === undefined) last.options.push(entry);
    else sections.push({ label: undefined, options: [entry] });
  }
  return sections;
}

// Without the accents, so that "zol" finds "Żółty". The Polish l with a stroke
// has no decomposed form, so it is replaced by hand.
const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ł/gi, 'l')
    .toLowerCase();

/** Whether the search keeps a label: case and accents do not count. */
export const matches = (label: string, query: string) => plain(label).includes(plain(query.trim()));
