import * as SecureStore from 'expo-secure-store';
import type { ChatMessage, StoryChoice } from '../api/client';
import { getActiveChatContact, notifyNewMessages } from './messageNotify';
import { getCachedChat, saveChatCache } from './cache';
import { scaleMessageDelay } from '../settings/storage';

function seenKey(contactId: string) {
  return `darksoot_seen_${contactId}`;
}

export async function loadSeenIds(contactId: string): Promise<Set<string>> {
  try {
    const raw = await SecureStore.getItemAsync(seenKey(contactId));
    if (!raw) return new Set();
    const arr = JSON.parse(raw) as string[];
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

export async function saveSeenIds(contactId: string, ids: Set<string>) {
  try {
    await SecureStore.setItemAsync(seenKey(contactId), JSON.stringify([...ids]));
  } catch {
    // ignore
  }
}

function unreadKey(contactId: string) {
  return `darksoot_unread_${contactId}`;
}

const unreadAway = new Map<string, number>();

export function getUnread(contactId: string): number {
  return unreadAway.get(contactId) ?? 0;
}

export async function loadUnread(contactId: string): Promise<number> {
  if (unreadAway.has(contactId)) return unreadAway.get(contactId)!;
  try {
    const raw = await SecureStore.getItemAsync(unreadKey(contactId));
    const n = Math.max(0, Number.parseInt(raw ?? '0', 10) || 0);
    unreadAway.set(contactId, n);
    return n;
  } catch {
    unreadAway.set(contactId, 0);
    return 0;
  }
}

async function persistUnread(contactId: string, n: number) {
  unreadAway.set(contactId, n);
  try {
    await SecureStore.setItemAsync(unreadKey(contactId), String(n));
  } catch {
    // ignore
  }
}

export async function hydrateUnreads(contactIds: string[]) {
  await Promise.all(contactIds.map((id) => loadUnread(id)));
  emit();
}

export async function clearUnread(contactId: string) {
  await persistUnread(contactId, 0);
  emit();
}

export async function clearAllUnreads(contactIds: string[]) {
  await Promise.all(contactIds.map((id) => persistUnread(id, 0)));
  emit();
}

export function typingDelayMs(msg: ChatMessage): number {
  let ms: number;
  if (msg.delayMs != null) ms = clamp(msg.delayMs, 400, 4500);
  else if (msg.kind === 'image') ms = 1400;
  else {
    const len = (msg.text ?? '').length;
    ms = clamp(650 + len * 38, 800, 4200);
  }
  return scaleMessageDelay(ms);
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function wait(ms: number, isCancelled: () => boolean) {
  return new Promise<void>((resolve) => {
    const started = Date.now();
    const tick = () => {
      if (isCancelled() || Date.now() - started >= ms) {
        resolve();
        return;
      }
      setTimeout(tick, 40);
    };
    setTimeout(tick, Math.min(40, ms));
  });
}

export type DeliverySnapshot = {
  contactId: string;
  name: string;
  messages: ChatMessage[];
  deliveredCount: number;
  remaining: number;
  remainingNpc: number;
  unreadAway: number;
  typing: boolean;
  running: boolean;
  lastPreview: string;
  pendingChoices: StoryChoice[] | null;
};

type Job = {
  contactId: string;
  name: string;
  messages: ChatMessage[];
  index: number;
  pendingChoices: StoryChoice[] | null;
  typing: boolean;
  running: boolean;
  generation: number;
};

const jobs = new Map<string, Job>();
const listeners = new Set<() => void>();
let gen = 0;

function emit() {
  listeners.forEach((fn) => fn());
}

export function subscribeDelivery(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function getDelivery(contactId: string): DeliverySnapshot | null {
  const job = jobs.get(contactId);
  if (!job) return null;
  return snapshot(job);
}

function previewOf(msg: ChatMessage | undefined): string {
  if (!msg) return '';
  if (msg.kind === 'image') return '📷 Foto';
  return msg.text ?? '';
}

function snapshot(job: Job): DeliverySnapshot {
  const last = job.index >= 0 ? job.messages[job.index] : undefined;
  const rest = job.messages.slice(job.index + 1);
  return {
    contactId: job.contactId,
    name: job.name,
    messages: job.messages,
    deliveredCount: job.index + 1,
    remaining: rest.length,
    remainingNpc: rest.filter((m) => m.from === 'npc').length,
    unreadAway: getUnread(job.contactId),
    typing: job.typing,
    running: job.running,
    lastPreview: previewOf(last),
    pendingChoices: job.running ? null : job.pendingChoices,
  };
}

async function persistJob(job: Job) {
  const prev = getCachedChat(job.contactId);
  await saveChatCache({
    contactId: job.contactId,
    name: job.name,
    status: prev?.status ?? '',
    messages: job.messages,
    pendingChoices: job.running ? prev?.pendingChoices ?? null : job.pendingChoices,
    flags: prev?.flags ?? {},
    deliveredIndex: job.index,
  });
}

export function lastConsecutiveSeenIndex(
  messages: ChatMessage[],
  seen: Set<string>,
): number {
  let i = -1;
  for (let k = 0; k < messages.length; k++) {
    if (!seen.has(messages[k].id)) break;
    i = k;
  }
  return i;
}

export function whenDeliveryIdle(contactId: string): Promise<void> {
  return new Promise((resolve) => {
    const check = () => {
      const job = jobs.get(contactId);
      if (!job || !job.running) {
        unsub();
        resolve();
      }
    };
    const unsub = subscribeDelivery(check);
    check();
  });
}

export function cancelAllDeliveries() {
  for (const job of jobs.values()) {
    job.generation = -1;
    job.running = false;
    job.typing = false;
  }
  jobs.clear();
  unreadAway.clear();
  emit();
}

export function ensureDelivery(opts: {
  contactId: string;
  name: string;
  messages: ChatMessage[];
  lastDeliveredIndex: number;
  pendingChoices: StoryChoice[] | null;
}) {
  const existing = jobs.get(opts.contactId);
  if (existing?.running) {
    existing.name = opts.name;
    existing.messages = opts.messages;
    existing.pendingChoices = opts.pendingChoices;
    if (opts.lastDeliveredIndex > existing.index) {
      existing.index = opts.lastDeliveredIndex;
    }
    emit();
    return;
  }

  if (opts.lastDeliveredIndex >= opts.messages.length - 1) {
    const job: Job = {
      contactId: opts.contactId,
      name: opts.name,
      messages: opts.messages,
      index: opts.messages.length - 1,
      pendingChoices: opts.pendingChoices,
      typing: false,
      running: false,
      generation: ++gen,
    };
    jobs.set(opts.contactId, job);
    void persistJob(job);
    emit();
    return;
  }

  const job: Job = {
    contactId: opts.contactId,
    name: opts.name,
    messages: opts.messages,
    index: opts.lastDeliveredIndex,
    pendingChoices: opts.pendingChoices,
    typing: false,
    running: true,
    generation: ++gen,
  };
  jobs.set(opts.contactId, job);
  emit();
  void runLoop(job);
}

async function runLoop(job: Job) {
  const myGen = job.generation;
  const cancelled = () => job.generation !== myGen;

  while (job.index + 1 < job.messages.length) {
    if (cancelled()) return;
    const msg = job.messages[job.index + 1];

    if (msg.from === 'npc') {
      job.typing = true;
      emit();
      await wait(typingDelayMs(msg), cancelled);
      if (cancelled()) return;
      job.typing = false;
    } else {
      await wait(scaleMessageDelay(220), cancelled);
      if (cancelled()) return;
    }

    job.index += 1;
    const seen = await loadSeenIds(job.contactId);
    seen.add(msg.id);
    await saveSeenIds(job.contactId, seen);
    void persistJob(job);

    if (getActiveChatContact() !== job.contactId && msg.from === 'npc') {
      const current = await loadUnread(job.contactId);
      await persistUnread(job.contactId, current + 1);
      notifyNewMessages(job.contactId, 1, {
        name: job.name,
        preview: previewOf(msg),
      });
    }

    emit();
    if (msg.from === 'npc') {
      await wait(scaleMessageDelay(260), cancelled);
      if (cancelled()) return;
    }
  }

  if (cancelled()) return;
  job.running = false;
  job.typing = false;
  void persistJob(job);
  emit();
}
