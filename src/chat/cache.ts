import {
  documentDirectory,
  writeAsStringAsync,
  readAsStringAsync,
  deleteAsync,
} from 'expo-file-system/legacy';
import type { ChatMessage, StoryChoice } from '../api/client';

export type ChatCache = {
  contactId: string;
  name: string;
  status: string;
  messages: ChatMessage[];
  pendingChoices: StoryChoice[] | null;
  flags: Record<string, boolean>;
  deliveredIndex: number;
};

const memory = new Map<string, ChatCache>();

function filePath(contactId: string) {
  const root = documentDirectory;
  if (!root) return null;
  return `${root}darksoot_chat_${contactId}.json`;
}

export function getCachedChat(contactId: string): ChatCache | null {
  return memory.get(contactId) ?? null;
}

export async function loadChatCache(
  contactId: string,
): Promise<ChatCache | null> {
  const hit = memory.get(contactId);
  if (hit) return hit;
  const path = filePath(contactId);
  if (!path) return null;
  try {
    const raw = await readAsStringAsync(path);
    const parsed = JSON.parse(raw) as ChatCache;
    if (!parsed || !Array.isArray(parsed.messages)) return null;
    memory.set(contactId, parsed);
    return parsed;
  } catch {
    return null;
  }
}

export async function saveChatCache(cache: ChatCache) {
  memory.set(cache.contactId, cache);
  const path = filePath(cache.contactId);
  if (!path) return;
  try {
    await writeAsStringAsync(path, JSON.stringify(cache));
  } catch {
    // ignore
  }
}

export async function clearChatCaches(contactIds: string[]) {
  for (const id of contactIds) memory.delete(id);
  await Promise.all(
    contactIds.map((id) => {
      const path = filePath(id);
      if (!path) return Promise.resolve();
      return deleteAsync(path, { idempotent: true }).catch(() => undefined);
    }),
  );
}
