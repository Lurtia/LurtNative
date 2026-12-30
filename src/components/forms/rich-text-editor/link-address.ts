import { safeUrl } from '../../typography/markdown/safe-url';

/**
 * The address as it goes into a link, or `null` for one that cannot be linked.
 * `example.com` gets `https://`, and a mail address `mailto:`.
 */
export function linkAddress(typed: string): string | null {
  const url = typed.trim();
  if (!url || /\s/.test(url)) return null;
  if (/^[^@/:]+@[^@/:]+\.[^@/:]+$/.test(url)) return `mailto:${url}`;
  if (/^[\p{L}\p{N}-]+(\.[\p{L}\p{N}-]+)+(:\d+)?([/?#]|$)/u.test(url)) return `https://${url}`;
  return safeUrl(url) || null;
}
