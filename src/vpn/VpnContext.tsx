import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  DEFAULT_VPN,
  loadVpnState,
  subscribeVpn,
  type VpnState,
} from './store';

type VpnContextValue = {
  vpn: VpnState;
  connected: boolean;
};

const VpnContext = createContext<VpnContextValue | null>(null);

export function VpnProvider({ children }: { children: React.ReactNode }) {
  const [vpn, setVpn] = useState<VpnState>(DEFAULT_VPN);

  useEffect(() => {
    void loadVpnState();
    return subscribeVpn(setVpn);
  }, []);

  const value = useMemo(
    () => ({ vpn, connected: vpn.connected }),
    [vpn],
  );

  return <VpnContext.Provider value={value}>{children}</VpnContext.Provider>;
}

export function useVpn(): VpnContextValue {
  const ctx = useContext(VpnContext);
  if (!ctx) {
    throw new Error('useVpn must be used within VpnProvider');
  }
  return ctx;
}
