import * as SecureStore from 'expo-secure-store';

const VPN_KEY = 'darksoot_vpn_v1';

export type VpnServerId = 'lisbon' | 'berlin' | 'tokyo' | 'sao_paulo' | 'shadow';

export type VpnState = {
  connected: boolean;
  serverId: VpnServerId;
};

export const DEFAULT_VPN: VpnState = {
  connected: false,
  serverId: 'lisbon',
};

const SERVER_IDS: VpnServerId[] = [
  'lisbon',
  'berlin',
  'tokyo',
  'sao_paulo',
  'shadow',
];

let cache: VpnState = { ...DEFAULT_VPN };
let loaded = false;
const listeners = new Set<(state: VpnState) => void>();

function emit() {
  listeners.forEach((fn) => fn(cache));
}

export function getVpnState(): VpnState {
  return cache;
}

export function subscribeVpn(fn: (state: VpnState) => void): () => void {
  listeners.add(fn);
  fn(cache);
  return () => {
    listeners.delete(fn);
  };
}

export async function loadVpnState(): Promise<VpnState> {
  if (loaded) return cache;
  try {
    const raw = await SecureStore.getItemAsync(VPN_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<VpnState>;
      cache = {
        connected: Boolean(parsed.connected),
        serverId: SERVER_IDS.includes(parsed.serverId as VpnServerId)
          ? (parsed.serverId as VpnServerId)
          : 'lisbon',
      };
    }
  } catch {
    // ignore
  }
  loaded = true;
  emit();
  return cache;
}

export async function saveVpnState(next: VpnState): Promise<void> {
  cache = next;
  emit();
  await SecureStore.setItemAsync(VPN_KEY, JSON.stringify(next));
}
