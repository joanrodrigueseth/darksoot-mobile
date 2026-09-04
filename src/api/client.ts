import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { CONTACT_BANNER_KEYS, CONTACT_MEDIA_KEYS, contactPhone } from '../characters/assets';
import { formatHttpError } from './errors';

/**
 * Android emulator: localhost is the emulator itself → use 10.0.2.2
 * iOS simulator / web: localhost works
 * Physical device: set EXPO_PUBLIC_API_URL=http://<IP-da-maquina>:3000
 */
function resolveApiUrl(): string {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:3000';
  }
  return 'http://localhost:3000';
}

const API_URL = resolveApiUrl();

export type Player = {
  id: string;
  displayName: string;
  deviceId: string;
};

export type Contact = {
  id: string;
  name: string;
  status: string;
  avatarKey: string;
  phone?: string;
  unlocked: boolean;
  unread: number;
  lastMessage: string;
};

export type CharacterProfile = {
  id: string;
  name: string;
  displayName: string;
  status: string;
  phone: string;
  pronouns: string;
  zodiac: string;
  zodiacSymbol: string;
  bio: string;
  link: string;
  avatarKey: string;
  bannerKey: string;
  mediaKeys: string[];
  unlocked: boolean;
};

export type ChatMessage = {
  id: string;
  from: 'npc' | 'mc';
  kind: 'text' | 'image';
  text?: string;
  assetKey?: string;
  caption?: string;
  delayMs?: number;
  createdAt: string;
};

export type StoryChoice = {
  id: string;
  label: string;
  next: string;
  premium?: boolean;
  priceGems?: number;
  romantic?: boolean;
};

export type ChatEvent =
  | { type: 'unlock_minigame'; gameId: 'pendrive_match3' }
  | { type: 'chapter_complete'; chapterId: string }
  | { type: 'set_flag'; flag: string };

let tokenCache: string | null = null;

async function getToken(): Promise<string | null> {
  if (tokenCache) return tokenCache;
  tokenCache = await SecureStore.getItemAsync('darksoot_token');
  return tokenCache;
}

export async function setToken(token: string) {
  tokenCache = token;
  await SecureStore.setItemAsync('darksoot_token', token);
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string>),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${path}`, { ...init, headers });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(formatHttpError(res.status, body));
  }
  return res.json() as Promise<T>;
}

function randomDeviceId() {
  return `dev_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export async function ensureGuestAuth(): Promise<Player> {
  let deviceId = await SecureStore.getItemAsync('darksoot_device');
  if (!deviceId) {
    deviceId = randomDeviceId();
    await SecureStore.setItemAsync('darksoot_device', deviceId);
  }

  let displayName = 'Mc';
  try {
    const raw = await SecureStore.getItemAsync('darksoot_profile_v1');
    if (raw) {
      const parsed = JSON.parse(raw) as { displayName?: string };
      if (parsed.displayName?.trim()) displayName = parsed.displayName.trim();
    }
  } catch {
    // ignore
  }

  const data = await request<{ token: string; player: Player }>('/auth/guest', {
    method: 'POST',
    body: JSON.stringify({ deviceId, displayName }),
  });
  await setToken(data.token);
  return data.player;
}

export async function updateDisplayName(displayName: string) {
  return request<{
    player: Player;
  }>('/auth/me', {
    method: 'PATCH',
    body: JSON.stringify({ displayName }),
  });
}

const LOCAL_UNLOCKED = new Set(['lowe', 'liv']);

function mergeLocalContacts(contacts: Contact[]): Contact[] {
  const list = contacts.map((c) => ({
    ...c,
    unlocked: Boolean(c.unlocked) || LOCAL_UNLOCKED.has(c.id),
    phone: contactPhone(c.id, c.phone ?? ''),
  }));
  if (!list.some((c) => c.id === 'liv')) {
    const liv: Contact = {
      id: 'liv',
      name: 'Liv',
      status: 'Online agora',
      avatarKey: 'liv',
      phone: contactPhone('liv'),
      unlocked: true,
      unread: 0,
      lastMessage: 'Nova conversa',
    };
    const afterLowe = list.findIndex((c) => c.id === 'lowe');
    list.splice(afterLowe >= 0 ? afterLowe + 1 : list.length, 0, liv);
  }
  return list;
}

export async function fetchContacts() {
  const data = await request<{ contacts: Contact[] }>('/contacts');
  return { contacts: mergeLocalContacts(data.contacts) };
}

export async function fetchContactProfile(contactId: string) {
  const data = await request<{ profile: CharacterProfile }>(
    `/contacts/${contactId}/profile`,
  );
  return {
    profile: {
      ...data.profile,
      phone: contactPhone(contactId, data.profile.phone),
      mediaKeys:
        data.profile.unlocked && CONTACT_MEDIA_KEYS[contactId]
          ? [...CONTACT_MEDIA_KEYS[contactId]]
          : data.profile.mediaKeys.filter((k) => k !== 'ruby_notebook'),
      bannerKey: CONTACT_BANNER_KEYS[contactId] ?? data.profile.bannerKey,
      link:
        contactId === 'lowe' || /findruby\.local/i.test(data.profile.link ?? '')
          ? ''
          : data.profile.link,
    },
  };
}

/** Apaga só o histórico de mensagens já vistas no aparelho. */
export async function clearLocalSeen(contactIds: string[]) {
  const { cancelAllDeliveries, clearAllUnreads } = await import('../chat/delivery');
  const { clearChatCaches } = await import('../chat/cache');
  cancelAllDeliveries();
  await clearAllUnreads(contactIds);
  await clearChatCaches(contactIds);
  await Promise.all(
    contactIds.map((id) =>
      Promise.all([
        SecureStore.deleteItemAsync(`darksoot_seen_${id}`),
        SecureStore.deleteItemAsync(`darksoot_unread_${id}`),
      ]),
    ),
  );
}

/** Apaga sessão e histórico visto no aparelho (progresso volta do zero). */
export async function resetLocalProgress(contactIds: string[]) {
  const { cancelAllDeliveries } = await import('../chat/delivery');
  const { clearChatCaches } = await import('../chat/cache');
  cancelAllDeliveries();
  await clearChatCaches(contactIds);
  tokenCache = null;
  await Promise.all([
    SecureStore.deleteItemAsync('darksoot_token'),
    SecureStore.deleteItemAsync('darksoot_device'),
    ...contactIds.map((id) =>
      Promise.all([
        SecureStore.deleteItemAsync(`darksoot_seen_${id}`),
        SecureStore.deleteItemAsync(`darksoot_unread_${id}`),
      ]),
    ),
  ]);
}

/** Reinicia o episódio atual no servidor (mantém conta/perfil). */
export async function resetEpisode() {
  const data = await request<{ ok: boolean; mode: string; chapterId: string }>(
    '/chapters/1/reset',
    { method: 'POST', body: '{}' },
  );
  const contacts = await fetchContacts();
  await clearLocalSeen(contacts.contacts.map((c) => c.id));
  return data;
}

export type Chapter1Progress = {
  chapter: {
    id: string;
    title: string;
    status: string;
    currentNodeId?: string | null;
    flags: Record<string, unknown>;
  };
  minigame: {
    gameId: string;
    score: number;
    completed: boolean;
    available: boolean;
    objective: string | null;
  };
};

/** Progresso do Capítulo 1 + se o minigame está liberado agora. */
export async function fetchChapter1(): Promise<Chapter1Progress> {
  return request<Chapter1Progress>('/chapters/1');
}

/** Reinicia toda a história no servidor (mantém conta/perfil). */
export async function resetStory() {
  const data = await request<{ ok: boolean; mode: string }>(
    '/chapters/reset-story',
    { method: 'POST', body: '{}' },
  );
  const contacts = await fetchContacts();
  await clearLocalSeen(contacts.contacts.map((c) => c.id));
  return data;
}

export async function fetchChat(contactId: string) {
  return request<{
    contact: Contact;
    messages: ChatMessage[];
    currentNodeId: string | null;
    pendingChoices: StoryChoice[] | null;
    events: ChatEvent[];
    flags: Record<string, boolean>;
    storyVersion?: number;
  }>(`/chats/${contactId}`);
}

export async function sendChoice(contactId: string, choiceId: string) {
  return request<{
    newMessages: ChatMessage[];
    messages: ChatMessage[];
    currentNodeId: string;
    pendingChoices: StoryChoice[] | null;
    events: ChatEvent[];
    flags: Record<string, boolean>;
  }>(`/chats/${contactId}/choice`, {
    method: 'POST',
    body: JSON.stringify({ choiceId }),
  });
}

export async function completePendrive(score: number) {
  return request<{
    ok: boolean;
    newMessages?: ChatMessage[];
    messages: ChatMessage[];
    events: ChatEvent[];
    flags?: Record<string, boolean>;
  }>('/minigames/pendrive/complete', {
    method: 'POST',
    body: JSON.stringify({ score }),
  });
}

export { API_URL };
