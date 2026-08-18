import { t } from '../i18n';
import type { UiKey } from '../i18n/ui';

/** Maps known API error strings/codes to i18n keys. */
const ERROR_KEYS: Record<string, UiKey> = {
  MINIGAME_LOCKED: 'error.minigameLocked',
  'Minigame not unlocked': 'error.minigameLocked',
  UNAUTHORIZED: 'error.session',
  FORBIDDEN: 'error.forbidden',
  NOT_FOUND: 'error.notFound',
};

function extractErrorPayload(body: string): {
  code?: string;
  message?: string;
} {
  const trimmed = body.trim();
  if (!trimmed) return {};
  try {
    const parsed = JSON.parse(trimmed) as {
      error?: unknown;
      message?: unknown;
      code?: unknown;
    };
    const message =
      typeof parsed.error === 'string'
        ? parsed.error
        : typeof parsed.message === 'string'
          ? parsed.message
          : undefined;
    const code = typeof parsed.code === 'string' ? parsed.code : undefined;
    return { code, message };
  } catch {
    return { message: trimmed };
  }
}

/**
 * Formats HTTP failure bodies into a short user-facing message
 * (no raw JSON / status prefixes).
 */
export function formatHttpError(status: number, body: string): string {
  const { code, message } = extractErrorPayload(body);
  if (code && ERROR_KEYS[code]) return t(ERROR_KEYS[code]);
  if (message && ERROR_KEYS[message]) return t(ERROR_KEYS[message]);
  if (message && !/^[\s{[]/.test(message) && message.length < 180) {
    return message;
  }
  if (status === 400) return t('error.action');
  if (status === 401) return t('error.session');
  if (status === 403) return t('error.forbidden');
  if (status === 404) return t('error.notFound');
  if (status >= 500) return t('error.server');
  return t('error.generic');
}

/** Formats unknown thrown values (Error, string, etc.) for toasts. */
export function formatApiError(
  err: unknown,
  fallback?: string,
): string {
  const fb = fallback ?? t('error.generic');
  if (!(err instanceof Error) || !err.message.trim()) return fb;

  const raw = err.message.trim();

  // Legacy shape: `400: {"error":"..."}`
  const legacy = raw.match(/^(\d{3}):\s*([\s\S]+)$/);
  if (legacy) {
    return formatHttpError(Number(legacy[1]), legacy[2]);
  }

  if (ERROR_KEYS[raw]) return t(ERROR_KEYS[raw]);

  if (raw.startsWith('{') || raw.startsWith('[')) {
    return formatHttpError(0, raw);
  }

  return raw;
}
