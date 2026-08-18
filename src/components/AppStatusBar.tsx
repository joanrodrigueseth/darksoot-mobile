import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { subscribeWallet } from '../themes/storage';
import { useAppTheme } from '../theme/ThemeContext';
import { useVpn } from '../vpn/VpnContext';
import { Fonts } from '../theme/fonts';
import { GemIcon } from './GemIcon';

export const APP_STATUS_BAR_MIN = 28;

export function useAppStatusBarHeight(): number {
  const insets = useSafeAreaInsets();
  return Math.max(insets.top, APP_STATUS_BAR_MIN);
}

function formatTime(date: Date): string {
  return `${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export function AppStatusBar() {
  const insets = useSafeAreaInsets();
  const { colors, scheme } = useAppTheme();
  const { connected } = useVpn();
  const [now, setNow] = useState(() => new Date());
  const [gems, setGems] = useState(0);
  const height = Math.max(insets.top, APP_STATUS_BAR_MIN);
  const fg = scheme === 'light' ? '#1c1c1e' : '#ffffff';

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => subscribeWallet((w) => setGems(w.gems)), []);

  return (
    <View
      style={[
        styles.wrap,
        {
          height,
          backgroundColor: colors.bg,
          paddingTop: Math.max(0, insets.top - 22),
        },
      ]}
    >
      <View style={styles.row}>
        <View style={styles.left}>
          <Text style={[styles.time, { color: fg }]}>{formatTime(now)}</Text>
          {connected ? (
            <Ionicons
              name="key"
              size={13}
              color={fg}
              style={styles.key}
              accessibilityLabel="VPN ativa"
            />
          ) : null}
        </View>
        <View style={styles.right}>
          <Ionicons name="cellular" size={13} color={fg} />
          <Ionicons name="wifi" size={14} color={fg} />
          <Ionicons name="battery-full" size={16} color={fg} />
          <View style={styles.gems}>
            <GemIcon size={13} />
            <Text style={[styles.gemsText, { color: fg }]}>{gems}</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    justifyContent: 'flex-end',
    paddingBottom: 4,
    paddingHorizontal: 16,
    zIndex: 50,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 18,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  time: {
    fontFamily: Fonts.semibold,
    fontSize: 13,
    letterSpacing: 0.2,
  },
  key: { marginTop: 1 },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  gems: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginLeft: 2,
  },
  gemsText: {
    fontFamily: Fonts.semibold,
    fontSize: 12,
  },
});
