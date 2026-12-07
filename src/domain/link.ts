/**
 * A link a person typed, made safe to open: only http and https, and a missing
 * scheme is added. Returns null when it is empty or not a usable web address.
 */
export function webLink(raw: string | undefined): string | null {
  const text = (raw ?? '').trim();
  if (!text) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    return url.hostname.includes('.') || url.hostname === 'localhost' ? url.href : null;
  } catch {
    return null;
  }
}
