/** Maps known API error strings/codes to PT-BR user copy. */
const ERROR_COPY: Record<string, string> = {
  MINIGAME_LOCKED:
    'O minigame só fica disponível com um objetivo ativo — por exemplo, descriptografar o pendrive.',
  'Minigame not unlocked':
    'O minigame só fica disponível com um objetivo ativo — por exemplo, descriptografar o pendrive.',
  UNAUTHORIZED: 'Sessão expirada. Reinicie o app e tente de novo.',
  FORBIDDEN: 'Você não tem permissão para esta ação.',
  NOT_FOUND: 'Conteúdo não encontrado.',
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
  if (code && ERROR_COPY[code]) return ERROR_COPY[code];
  if (message && ERROR_COPY[message]) return ERROR_COPY[message];
  if (message && !/^[\s{[]/.test(message) && message.length < 180) {
    return message;
  }
  if (status === 400) return 'Não foi possível concluir esta ação.';
  if (status === 401) return ERROR_COPY.UNAUTHORIZED;
  if (status === 403) return ERROR_COPY.FORBIDDEN;
  if (status === 404) return ERROR_COPY.NOT_FOUND;
  if (status >= 500) return 'Servidor indisponível. Tente novamente em instantes.';
  return 'Algo deu errado. Tente novamente.';
}

/** Formats unknown thrown values (Error, string, etc.) for toasts. */
export function formatApiError(
  err: unknown,
  fallback = 'Algo deu errado. Tente novamente.',
): string {
  if (!(err instanceof Error) || !err.message.trim()) return fallback;

  const raw = err.message.trim();

  // Legacy shape: `400: {"error":"..."}`
  const legacy = raw.match(/^(\d{3}):\s*([\s\S]+)$/);
  if (legacy) {
    return formatHttpError(Number(legacy[1]), legacy[2]);
  }

  // Already a known key
  if (ERROR_COPY[raw]) return ERROR_COPY[raw];

  // JSON blob without status
  if (raw.startsWith('{') || raw.startsWith('[')) {
    return formatHttpError(0, raw);
  }

  return raw;
}
