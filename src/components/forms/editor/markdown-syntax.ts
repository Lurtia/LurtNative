// How a mention and an uploaded file are written in Markdown, the same in both
// editors and in the renderer.

import type { PickedFile } from '../../../lib/files';
import type { EditorMention, EditorUploadResult } from './types';

const escapeLabel = (label: string) => label.replace(/[\\[\]]/g, '\\$&');

/** A space or a parenthesis would end the address. */
export const escapeUrl = (url: string) =>
  url.replace(/[\s()<>]/g, (char) =>
    char === '(' ? '%28' : char === ')' ? '%29' : encodeURIComponent(char),
  );

export const mentionMarkdown = ({ id, label }: Pick<EditorMention, 'id' | 'label'>) =>
  `[@${escapeLabel(label)}](mention:${id})`;

/** A picker may give no type; the name still tells a picture. */
const isImage = ({ mimeType, name }: PickedFile) =>
  mimeType ? mimeType.startsWith('image/') : /\.(png|jpe?g|gif|webp|heic|avif|bmp)$/i.test(name);

/** The name and the address a finished upload goes in with. */
export function uploadedFile({ url, name }: EditorUploadResult, file: PickedFile) {
  const text = (name ?? file.name).replace(/\s+/g, ' ');
  const image = isImage(file);
  return { url: escapeUrl(url), name: text, image };
}

export function fileMarkdown(result: EditorUploadResult, file: PickedFile) {
  const { url, name, image } = uploadedFile(result, file);
  return `${image ? '!' : ''}[${escapeLabel(name)}](${url})`;
}
