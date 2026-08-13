import { Linking, Platform } from 'react-native';
import { notifyError } from '../notify/AppNotify';

/** Detects http(s) and www. URLs in free text. */
export const URL_IN_TEXT_RE =
  /(?:https?:\/\/|www\.)[^\s<>"'[\]]+/gi;

export function normalizeExternalUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (
    /^(https?|mailto|tel|youtube|vnd\.youtube|market|geo):/i.test(trimmed)
  ) {
    return trimmed;
  }

  if (/^www\./i.test(trimmed)) {
    return `https://${trimmed}`;
  }

  // bare domain: example.com / findruby.local/path
  if (/^[\w.-]+\.[a-z0-9.-]+([/:?#].*)?$/i.test(trimmed)) {
    return `https://${trimmed}`;
  }

  return null;
}

function youtubeDeepLink(httpsUrl: string): string | null {
  try {
    const u = new URL(httpsUrl);
    const host = u.hostname.replace(/^www\./i, '').toLowerCase();
    if (host !== 'youtube.com' && host !== 'm.youtube.com' && host !== 'youtu.be') {
      return null;
    }

    let videoId: string | null = u.searchParams.get('v');
    if (!videoId && host === 'youtu.be') {
      videoId = u.pathname.replace(/^\//, '').split(/[/?#]/)[0] || null;
    }
    if (!videoId) {
      const shorts = u.pathname.match(/\/(?:shorts|embed|live)\/([^/?#]+)/i);
      videoId = shorts?.[1] ?? null;
    }
    if (!videoId) return null;

    return Platform.OS === 'ios'
      ? `youtube://watch?v=${videoId}`
      : `vnd.youtube:${videoId}`;
  } catch {
    return null;
  }
}

/**
 * Opens a URL in the system browser or the default handler app
 * (YouTube, Maps, mail, etc.).
 */
export async function openExternalUrl(raw: string): Promise<boolean> {
  const url = normalizeExternalUrl(raw);
  if (!url) {
    notifyError('Link inválido', raw.trim() || 'URL vazia');
    return false;
  }

  const candidates: string[] = [];
  if (/^https?:\/\//i.test(url)) {
    const yt = youtubeDeepLink(url);
    if (yt) candidates.push(yt);
  }
  candidates.push(url);

  for (const candidate of candidates) {
    try {
      await Linking.openURL(candidate);
      return true;
    } catch {
      // try next candidate
    }
  }

  notifyError('Não foi possível abrir o link', url);
  return false;
}

export type TextPart = { text: string; url?: string };

export function splitTextWithUrls(text: string): TextPart[] {
  const parts: TextPart[] = [];
  const re = new RegExp(URL_IN_TEXT_RE.source, URL_IN_TEXT_RE.flags);
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = re.exec(text)) != null) {
    if (match.index > last) {
      parts.push({ text: text.slice(last, match.index) });
    }
    const raw = match[0].replace(/[.,;:!?)]+$/g, '');
    const trailing = match[0].slice(raw.length);
    parts.push({ text: raw, url: normalizeExternalUrl(raw) ?? raw });
    if (trailing) parts.push({ text: trailing });
    last = match.index + match[0].length;
  }
  if (last < text.length) {
    parts.push({ text: text.slice(last) });
  }
  return parts.length > 0 ? parts : [{ text }];
}
