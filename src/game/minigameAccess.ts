import { fetchChapter1 } from '../api/client';
import { formatApiError } from '../api/errors';
import { notifyError, notifyWarning } from '../notify/AppNotify';

/**
 * Returns true when the player may enter the pendrive match-3
 * (active story objective). Shows a toast and returns false otherwise.
 */
export async function ensureMinigameAllowed(): Promise<boolean> {
  try {
    const data = await fetchChapter1();
    if (data.minigame.available) return true;

    notifyWarning(
      'Sem objetivo ativo',
      'Continue a história para liberar um objetivo.',
    );
    return false;
  } catch (e) {
    notifyError('Erro', formatApiError(e, 'Não foi possível verificar o minigame.'));
    return false;
  }
}
