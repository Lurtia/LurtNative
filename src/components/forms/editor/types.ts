import type { ReactNode } from 'react';

import type { PickedFile } from '../../../lib/files';

/** A person, or anything else, that `@` offers. */
export interface EditorMention {
  /** Goes into the text, `[@Name](mention:id)`: no spaces or parentheses. */
  id: string;
  /** The name, shown in the list and in the text. */
  label: string;
  /** Said after the name in the list, such as an e-mail address. */
  description?: string;
  /** Before the name in the list. @default a round badge with the initials */
  icon?: ReactNode;
}

/** A command of your own in the `/` menu. */
export interface EditorCommand {
  /** Tells the command from the others; one of a built-in command replaces it. */
  id: string;
  /** Shown in the list, and what typing after `/` searches. */
  label: string;
  /** Other words that find it. */
  keywords?: string;
  /** Said quietly after the label, such as a shortcut. */
  hint?: string;
  icon?: ReactNode;
  /** Markdown put where the `/` and what followed it were. */
  insert?: string;
  /** Called when the command is picked, after the `/` is taken out. */
  onSelect?: () => void;
}

/** What an upload ends with. */
export interface EditorUploadResult {
  /** Where the file is now. It goes into the text. */
  url: string;
  /** The text of the link, or of the image. @default the name of the file */
  name?: string;
}

/**
 * Sends one file wherever it is kept. The editor shows it while it goes, and
 * puts a link to the result into the text, or the image itself for an image.
 * Resolve with `null` to put nothing in; reject to offer a retry.
 */
export type EditorUpload = (
  file: PickedFile,
  options: {
    /** Aborted when the upload is cancelled or the editor goes away. */
    signal: AbortSignal;
    /** How much is sent, from 0 to 100. */
    onProgress: (percent: number) => void;
  },
) => Promise<EditorUploadResult | null | undefined>;

/** A row of a list of your own, such as an issue or an emoji. */
export interface EditorSuggestion {
  /** Tells the rows of one list apart. */
  id: string;
  /** Shown in the list, and what typing searches. */
  label: string;
  /** Said under the label. */
  description?: string;
  /** Said quietly at the end of the row, such as a number. */
  hint?: string;
  /** Before the label. An emoji goes here too. */
  icon?: ReactNode;
  /** Other words that find it. */
  keywords?: string;
  /** Markdown put where the character and what followed it were. */
  insert: string;
}

/** A list of your own that a character opens, as `@` and `/` open theirs. */
export interface EditorTrigger {
  /**
   * One character that is no letter, digit or space, such as `#` or `:`. `@`
   * and `/` are free only without `mentions` and with `commands={false}`.
   */
  character: string;
  /** Names the list, and heads it. */
  label: string;
  /**
   * The rows. An array is matched against what is typed. A function is asked
   * whenever that changes and its answer is shown as it is, so it can search a
   * server; `signal` is aborted once the answer is of no use.
   */
  items:
    | readonly EditorSuggestion[]
    | ((
        query: string,
        options: { signal: AbortSignal },
      ) => readonly EditorSuggestion[] | Promise<readonly EditorSuggestion[]>);
  /**
   * How much has to be typed before the list opens. Raise it for a character
   * that prose uses, such as `:`.
   * @default 0
   */
  minQuery?: number;
  /** Lets the query hold single spaces, to search for titles. @default false */
  allowSpaces?: boolean;
}
