import React, { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { notifySuccess, notifyWarning } from '../notify/AppNotify';
import { useAppTheme } from '../theme/ThemeContext';
import { useI18n } from '../i18n/I18nContext';
import type { UiKey } from '../i18n/ui';
import {
  DEFAULT_VPN,
  loadVpnState,
  saveVpnState,
  type VpnServerId,
  type VpnState,
} from '../vpn/store';

type ServerId = VpnServerId;

type VpnServer = {
  id: ServerId;
  name: string;
  country: string;
  pingMs: number;
  load: number;
};

const SERVERS: VpnServer[] = [
  { id: 'lisbon', name: 'Lisboa', country: 'PT', pingMs: 28, load: 42 },
  { id: 'berlin', name: 'Berlim', country: 'DE', pingMs: 51, load: 63 },
  { id: 'tokyo', name: 'Tóquio', country: 'JP', pingMs: 188, load: 35 },
  { id: 'sao_paulo', name: 'São Paulo', country: 'BR', pingMs: 18, load: 71 },
  { id: 'shadow', name: 'Shadow Node', country: '??', pingMs: 96, load: 12 },
];

type Props = {
  topInset: number;
  onBack: () => void;
};

function serverNameKey(id: ServerId): UiKey {
  if (id === 'sao_paulo') return 'vpn.saopaulo';
  if (id === 'lisbon') return 'vpn.lisbon';
  if (id === 'berlin') return 'vpn.berlin';
  if (id === 'tokyo') return 'vpn.tokyo';
  return 'vpn.shadow';
}

function fakeIp(serverId: ServerId): string {
  const map: Record<ServerId, string> = {
    lisbon: '185.246.208.',
    berlin: '91.132.144.',
    tokyo: '103.86.96.',
    sao_paulo: '177.54.148.',
    shadow: '10.66.13.',
  };
  const base = map[serverId];
  const last = (serverId.charCodeAt(0) * 17) % 200 + 20;
  return `${base}${last}`;
}

export function VpnApp({ topInset, onBack }: Props) {
  const { colors, scheme } = useAppTheme();
  const { t } = useI18n();
  const [state, setState] = useState<VpnState>(DEFAULT_VPN);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    void loadVpnState().then((s) => {
      if (!alive) return;
      setState(s);
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  const persist = async (next: VpnState) => {
    setState(next);
    await saveVpnState(next);
  };

  const server = useMemo(
    () => SERVERS.find((s) => s.id === state.serverId) ?? SERVERS[0],
    [state.serverId],
  );

  const toggle = async () => {
    if (busy) return;
    setBusy(true);
    await new Promise((r) => setTimeout(r, 700));
    const next = { ...state, connected: !state.connected };
    await persist(next);
    setBusy(false);
    if (next.connected) {
      notifySuccess(t('vpn.connected'), `${t(serverNameKey(server.id))} · ${fakeIp(server.id)}`);
    } else {
      notifyWarning(t('vpn.disconnected'), t('vpn.routeDefault'));
    }
  };

  const selectServer = async (id: ServerId) => {
    if (state.connected) {
      notifyWarning(t('vpn.disconnectFirst'), t('vpn.changeOff'));
      return;
    }
    await persist({ ...state, serverId: id });
  };

  const ringColors = state.connected
    ? ([colors.cyan, '#22c55e'] as const)
    : scheme === 'light'
      ? (['#cbd5e1', '#94a3b8'] as const)
      : (['#2a3140', '#1a1f2a'] as const);

  return (
    <View style={[styles.wrap, { backgroundColor: colors.bg }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: topInset + 10,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <Pressable onPress={onBack} hitSlop={10} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>VPN</Text>
        <View style={styles.backBtn} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <Pressable
            onPress={() => void toggle()}
            disabled={!ready || busy}
            style={({ pressed }) => [
              styles.ringOuter,
              pressed && styles.pressed,
              (!ready || busy) && styles.disabled,
            ]}
          >
            <LinearGradient
              colors={[ringColors[0], ringColors[1]]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.ring}
            >
              <View
                style={[styles.ringInner, { backgroundColor: colors.bg }]}
              >
                <Ionicons
                  name={state.connected ? 'shield-checkmark' : 'shield-outline'}
                  size={42}
                  color={state.connected ? colors.cyan : colors.textMuted}
                />
                <Text
                  style={[
                    styles.ringLabel,
                    {
                      color: state.connected ? colors.cyan : colors.textMuted,
                    },
                  ]}
                >
                  {busy
                    ? '…'
                    : state.connected
                      ? t('vpn.connectedStatus')
                      : t('vpn.disconnectedStatus')}
                </Text>
              </View>
            </LinearGradient>
          </Pressable>

          <Text style={[styles.statusLine, { color: colors.text }]}>
            {state.connected
              ? t('vpn.maskedIp', { ip: fakeIp(server.id) })
              : t('vpn.tapShield')}
          </Text>
          <Text style={[styles.statusSub, { color: colors.textMuted }]}>
            {t('vpn.server')}: {t(serverNameKey(server.id))} ({server.country})
          </Text>
        </View>

        <Text style={[styles.section, { color: colors.textMuted }]}>
          {t('vpn.servers')}
        </Text>
        {SERVERS.map((s) => {
          const selected = s.id === state.serverId;
          return (
            <Pressable
              key={s.id}
              onPress={() => void selectServer(s.id)}
              style={({ pressed }) => [
                styles.serverRow,
                {
                  backgroundColor: colors.surface,
                  borderColor: selected ? colors.cyan : colors.border,
                },
                pressed && styles.pressed,
              ]}
            >
              <View
                style={[
                  styles.flag,
                  {
                    backgroundColor:
                      s.id === 'shadow'
                        ? 'rgba(255,77,154,0.18)'
                        : 'rgba(92,225,255,0.12)',
                  },
                ]}
              >
                <Text style={{ color: colors.text, fontWeight: '800' }}>
                  {s.country}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.serverName, { color: colors.text }]}>
                  {t(serverNameKey(s.id))}
                </Text>
                <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                  {t('vpn.pingLoad', { ping: s.pingMs, load: s.load })}
                </Text>
              </View>
              {selected ? (
                <Ionicons name="checkmark-circle" size={20} color={colors.cyan} />
              ) : (
                <Ionicons
                  name="ellipse-outline"
                  size={20}
                  color={colors.textMuted}
                />
              )}
            </Pressable>
          );
        })}

        <Text style={[styles.disclaimer, { color: colors.textMuted }]}>
          {t('vpn.narrative')}
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: {
    width: 42,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '800',
  },
  content: { padding: 20, paddingBottom: 40 },
  hero: { alignItems: 'center', marginBottom: 28, marginTop: 12 },
  ringOuter: { marginBottom: 16 },
  ring: {
    width: 168,
    height: 168,
    borderRadius: 84,
    padding: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringInner: {
    width: '100%',
    height: '100%',
    borderRadius: 80,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ringLabel: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  statusLine: { fontSize: 15, fontWeight: '600' },
  statusSub: { marginTop: 4, fontSize: 13 },
  section: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 10,
  },
  serverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 10,
  },
  flag: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  serverName: { fontSize: 15, fontWeight: '700', marginBottom: 2 },
  disclaimer: {
    marginTop: 12,
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
  },
  pressed: { opacity: 0.82 },
  disabled: { opacity: 0.55 },
});
