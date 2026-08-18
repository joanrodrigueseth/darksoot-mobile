import { fetchContacts, type ChatMessage } from '../api/client';
import { getCachedChat, loadChatCache } from './cache';
import { getDelivery } from './delivery';
import { mediaEntry, mediaThumb } from '../characters/assets';
import type { MediaKind } from '../components/MediaViewerModal';
import type { ImageSourcePropType } from 'react-native';

export type ReceivedChatMedia = {
  id: string;
  assetKey: string;
  kind: MediaKind;
  source: ImageSourcePropType | number;
  thumb: ImageSourcePropType;
  album: string;
};

function visibleMessages(contactId: string, cached: ChatMessage[]): ChatMessage[] {
  const live = getDelivery(contactId);
  if (live) {
    return live.messages.slice(0, Math.max(0, live.deliveredCount));
  }
  const mem = getCachedChat(contactId);
  if (mem && mem.deliveredIndex >= 0) {
    return mem.messages.slice(0, mem.deliveredIndex + 1);
  }
  return cached;
}

/** Mídias enviadas por NPCs nas conversas (já entregues). */
export async function loadReceivedChatMedia(): Promise<ReceivedChatMedia[]> {
  const { contacts } = await fetchContacts();
  const out: ReceivedChatMedia[] = [];
  const seen = new Set<string>();

  for (const contact of contacts) {
    if (!contact.unlocked) continue;

    const cached =
      getCachedChat(contact.id) ?? (await loadChatCache(contact.id));
    const messages = visibleMessages(contact.id, cached?.messages ?? []);

    for (const msg of messages) {
      if (msg.from !== 'npc' || msg.kind !== 'image' || !msg.assetKey) continue;
      if (seen.has(msg.assetKey)) continue;
      const entry = mediaEntry(msg.assetKey);
      if (!entry) continue;
      const thumb =
        mediaThumb(msg.assetKey) ??
        (entry.kind === 'image' ? (entry.source as ImageSourcePropType) : null);
      if (!thumb) continue;
      seen.add(msg.assetKey);
      out.push({
        id: `${contact.id}_${msg.id}`,
        assetKey: msg.assetKey,
        kind: entry.kind,
        source: entry.source,
        thumb,
        album: contact.name,
      });
    }
  }

  return out.reverse();
}
