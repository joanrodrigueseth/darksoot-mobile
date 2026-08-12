import { AppState } from 'react-native';
import { playNotification } from '../audio/sounds';

/** Contact whose chat screen is currently focused (null = not in any chat). */
let activeContactId: string | null = null;

export function setActiveChatContact(contactId: string | null) {
  activeContactId = contactId;
}

export function getActiveChatContact() {
  return activeContactId;
}

/**
 * Play in-app message notification when new content arrives for a contact
 * the user is not currently viewing.
 */
export function notifyNewMessages(contactId: string, count = 1) {
  if (count <= 0) return;
  if (AppState.currentState !== 'active') return;
  if (activeContactId === contactId) return;
  void playNotification();
}
