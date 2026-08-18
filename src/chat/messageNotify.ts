import { AppState } from 'react-native';
import { notify } from '../notify/AppNotify';
import { navigateToChat } from '../navigation/ref';
import { getCachedSettings, loadSettings } from '../settings/storage';
import { t } from '../i18n';
import { translatePreview } from '../i18n/translate';

/** Contact whose chat screen is currently focused (null = not in any chat). */
let activeContactId: string | null = null;

export function setActiveChatContact(contactId: string | null) {
  activeContactId = contactId;
}

export function getActiveChatContact() {
  return activeContactId;
}

/**
 * In-app banner + som quando chega mensagem de um contato
 * que o usuário não está vendo.
 */
export function notifyNewMessages(
  contactId: string,
  count = 1,
  meta?: { name?: string; preview?: string },
) {
  if (count <= 0) return;
  if (AppState.currentState !== 'active') return;
  if (activeContactId === contactId) return;

  void (async () => {
    await loadSettings();
    if (!getCachedSettings().notifyEnabled) return;

    const name = meta?.name?.trim() || contactId;
    const preview =
      (meta?.preview?.trim()
        ? translatePreview(meta.preview)
        : '') ||
      (count > 1
        ? t('notify.newMessages', { count })
        : t('notify.newMessage'));

    notify({
      title: name,
      message: preview,
      variant: 'info',
      avatarKey: contactId,
      durationMs: 4200,
      onPress: () => navigateToChat(contactId),
    });
  })();
}
