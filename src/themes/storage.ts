import * as SecureStore from 'expo-secure-store';
import type { ChatThemeId } from './catalog';
import type { CoverId } from '../covers/catalog';

const KEY = 'darksoot_wallet_v1';
/** Saldo inicial (dev) — ajustar antes do release. */
const STARTING_GEMS = 3000;

export type WalletState = {
  gems: number;
  ownedThemeIds: ChatThemeId[];
  activeThemeId: ChatThemeId;
  ownedCoverIds: CoverId[];
};

const DEFAULT_WALLET: WalletState = {
  gems: STARTING_GEMS,
  ownedThemeIds: ['default'],
  activeThemeId: 'default',
  ownedCoverIds: [],
};

let cache: WalletState | null = null;
const listeners = new Set<(wallet: WalletState) => void>();

function emitWallet(wallet: WalletState) {
  listeners.forEach((fn) => fn(wallet));
}

export function subscribeWallet(fn: (wallet: WalletState) => void): () => void {
  listeners.add(fn);
  if (cache) fn(cache);
  else void loadWallet().then(fn);
  return () => {
    listeners.delete(fn);
  };
}

function asThemeIds(value: unknown): ChatThemeId[] {
  const owned = Array.isArray(value)
    ? ([...value] as ChatThemeId[])
    : (['default'] as ChatThemeId[]);
  if (!owned.includes('default')) owned.unshift('default');
  return owned;
}

function asCoverIds(value: unknown): CoverId[] {
  if (!Array.isArray(value)) return [];
  return value.filter((id): id is CoverId => typeof id === 'string');
}

export async function loadWallet(): Promise<WalletState> {
  if (cache) return cache;
  try {
    const raw = await SecureStore.getItemAsync(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<WalletState>;
      const storedGems =
        typeof parsed.gems === 'number' ? parsed.gems : STARTING_GEMS;
      const next: WalletState = {
        // Dev: garante pelo menos STARTING_GEMS em contas já existentes.
        gems: Math.max(storedGems, STARTING_GEMS),
        ownedThemeIds: asThemeIds(parsed.ownedThemeIds),
        activeThemeId: (parsed.activeThemeId as ChatThemeId) || 'default',
        ownedCoverIds: asCoverIds(parsed.ownedCoverIds),
      };
      cache = next;
      if (next.gems !== storedGems) {
        void SecureStore.setItemAsync(KEY, JSON.stringify(next));
      }
      return next;
    }
  } catch {
    // ignore
  }
  cache = {
    ...DEFAULT_WALLET,
    ownedThemeIds: [...DEFAULT_WALLET.ownedThemeIds],
    ownedCoverIds: [],
  };
  return cache;
}

export async function saveWallet(next: WalletState) {
  cache = next;
  emitWallet(next);
  await SecureStore.setItemAsync(KEY, JSON.stringify(next));
}

export async function purchaseTheme(themeId: ChatThemeId, price: number) {
  const wallet = await loadWallet();
  if (wallet.ownedThemeIds.includes(themeId)) {
    return { ok: true as const, wallet, alreadyOwned: true };
  }
  if (wallet.gems < price) {
    return { ok: false as const, reason: 'insufficient' as const, wallet };
  }
  const next: WalletState = {
    ...wallet,
    gems: wallet.gems - price,
    ownedThemeIds: [...wallet.ownedThemeIds, themeId],
    activeThemeId: themeId,
  };
  await saveWallet(next);
  return { ok: true as const, wallet: next, alreadyOwned: false };
}

export async function setActiveTheme(themeId: ChatThemeId) {
  const wallet = await loadWallet();
  if (!wallet.ownedThemeIds.includes(themeId)) {
    return { ok: false as const, reason: 'not_owned' as const, wallet };
  }
  const next = { ...wallet, activeThemeId: themeId };
  await saveWallet(next);
  return { ok: true as const, wallet: next };
}

export async function spendGems(amount: number) {
  const wallet = await loadWallet();
  if (amount <= 0) return { ok: true as const, wallet };
  if (wallet.gems < amount) {
    return { ok: false as const, reason: 'insufficient' as const, wallet };
  }
  const next: WalletState = { ...wallet, gems: wallet.gems - amount };
  await saveWallet(next);
  return { ok: true as const, wallet: next };
}

export async function refundGems(amount: number) {
  if (amount <= 0) return loadWallet();
  const wallet = await loadWallet();
  const next: WalletState = { ...wallet, gems: wallet.gems + amount };
  await saveWallet(next);
  return next;
}

export async function purchaseCover(coverId: CoverId, price: number) {
  const wallet = await loadWallet();
  if (wallet.ownedCoverIds.includes(coverId)) {
    return { ok: true as const, wallet, alreadyOwned: true };
  }
  if (wallet.gems < price) {
    return { ok: false as const, reason: 'insufficient' as const, wallet };
  }
  const next: WalletState = {
    ...wallet,
    gems: wallet.gems - price,
    ownedCoverIds: [...wallet.ownedCoverIds, coverId],
  };
  await saveWallet(next);
  return { ok: true as const, wallet: next, alreadyOwned: false };
}
