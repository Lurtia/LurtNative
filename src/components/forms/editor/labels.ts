/** The built-in words of the editors, to be replaced for translation. */
export interface EditorLabels {
  /** Names the toolbar. @default 'Formatting' */
  toolbar: string;
  /** @default 'Bold' */
  bold: string;
  /** @default 'Italic' */
  italic: string;
  /** @default 'Strikethrough' */
  strikethrough: string;
  /** @default 'Code' */
  code: string;
  /** The toolbar's heading button. @default 'Heading' */
  heading: string;
  /** @default 'Heading 1' */
  heading1: string;
  /** @default 'Heading 2' */
  heading2: string;
  /** @default 'Heading 3' */
  heading3: string;
  /** @default 'Link' */
  link: string;
  /** @default 'Quote' */
  quote: string;
  /** @default 'Bulleted list' */
  bullet: string;
  /** @default 'Numbered list' */
  numbered: string;
  /** @default 'Task list' */
  task: string;
  /** @default 'Code block' */
  codeBlock: string;
  /** @default 'Divider' */
  divider: string;
  /** @default 'Table' */
  table: string;
  /** The `/` command that mentions. @default 'Mention a person' */
  mention: string;
  /** The button and `/` command that upload. @default 'Attach file' */
  attach: string;
  /** @default 'Write' */
  write: string;
  /** @default 'Preview' */
  preview: string;
  /** Names the switch between the two. @default 'Editor mode' */
  mode: string;
  /** @default 'Nothing to preview' */
  emptyPreview: string;
  /** Names the list of `@`. @default 'People' */
  people: string;
  /** Names the list of `/`. @default 'Commands' */
  commands: string;
  /** Shown while `mentionsLoading`. @default 'Searching…' */
  searching: string;
  /** Announced as a list opens and narrows. @default (count) => `${count} suggestions` */
  suggestions: (count: number) => string;
  /** The list of files being sent. @default 'Uploads' */
  uploads: string;
  /** Under the name of a file that reports no progress. @default 'Uploading' */
  uploading: string;
  /** @default 'Upload failed. Try again.' */
  uploadFailed: string;
  /** Names the address of a link. @default 'Link address' */
  linkAddress: string;
  /** @default 'Apply' */
  linkApply: string;
  /** @default 'Remove link' */
  linkRemove: string;
  /** Shown for an address that cannot be linked. @default 'Enter a web or mail address' */
  linkInvalid: string;
  /** Closes the list of suggestions. @default 'Close suggestions' */
  closeSuggestions: string;
  /** Said before the name of a file, on the button that drops it. @default 'Remove' */
  removeUpload: string;
  /** Said before the name of a file, on the button that sends it again. @default 'Retry' */
  retryUpload: string;
  /** Said once a file is in the text. @default 'Uploaded' */
  uploaded: string;
}

export const defaultEditorLabels: EditorLabels = {
  toolbar: 'Formatting',
  bold: 'Bold',
  italic: 'Italic',
  strikethrough: 'Strikethrough',
  code: 'Code',
  heading: 'Heading',
  heading1: 'Heading 1',
  heading2: 'Heading 2',
  heading3: 'Heading 3',
  link: 'Link',
  quote: 'Quote',
  bullet: 'Bulleted list',
  numbered: 'Numbered list',
  task: 'Task list',
  codeBlock: 'Code block',
  divider: 'Divider',
  table: 'Table',
  mention: 'Mention a person',
  attach: 'Attach file',
  write: 'Write',
  preview: 'Preview',
  mode: 'Editor mode',
  emptyPreview: 'Nothing to preview',
  people: 'People',
  commands: 'Commands',
  searching: 'Searching…',
  suggestions: (count) => `${count} ${count === 1 ? 'suggestion' : 'suggestions'}`,
  uploads: 'Uploads',
  uploading: 'Uploading',
  uploadFailed: 'Upload failed. Try again.',
  linkAddress: 'Link address',
  linkApply: 'Apply',
  linkRemove: 'Remove link',
  linkInvalid: 'Enter a web or mail address',
  closeSuggestions: 'Close suggestions',
  removeUpload: 'Remove',
  retryUpload: 'Retry',
  uploaded: 'Uploaded',
};
