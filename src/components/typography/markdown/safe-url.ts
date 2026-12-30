const safeProtocol = /^(https?|mailto|tel)$/i;

/**
 * Keeps `http:`, `https:`, `mailto:`, `tel:` and relative URLs; anything else
 * (`javascript:`, `data:`, `vbscript:`, `file:`…) becomes `''`. The parser has
 * already decoded entities and escapes, so `&#106;avascript:` arrives here as
 * `javascript:`.
 */
export function safeUrl(url: string): string {
  const colon = url.indexOf(':');
  if (colon === -1) return url;
  // A colon after `/`, `?` or `#` is part of a relative URL.
  const delimiter = url.search(/[/?#]/);
  if (delimiter !== -1 && delimiter < colon) return url;
  return safeProtocol.test(url.slice(0, colon)) ? url : '';
}
