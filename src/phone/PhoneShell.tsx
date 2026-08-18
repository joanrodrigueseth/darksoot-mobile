import React, { useCallback, useEffect, useState } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemesPanel } from '../components/ThemesPanel';
import { TerminalApp } from '../components/TerminalApp';
import { WolfBrowserApp } from '../components/WolfBrowserApp';
import { VpnApp } from '../components/VpnApp';
import { phoneAppById } from './catalog';
import { formatPhoneTime } from './clock';
import { HomeScreen } from './HomeScreen';
import { LockScreen } from './LockScreen';
import { DEFAULT_WALLPAPER } from './wallpaper';
import { GalleryPhoneApp } from './apps/GalleryPhoneApp';
import { DialerPhoneApp } from './apps/DialerPhoneApp';
import { ContactsPhoneApp } from './apps/ContactsPhoneApp';
import { MapsPhoneApp } from './apps/MapsPhoneApp';
import { SignalPhoneApp } from './apps/SignalPhoneApp';
import { SettingsPhoneApp } from './apps/SettingsPhoneApp';
import {
  DEFAULT_PHONE,
  loadPhoneSettings,
  savePhoneSettings,
  type PhoneSettings,
} from './storage';
import { useI18n } from '../i18n/I18nContext';
import type { PhoneAppId, PhoneRoute } from './types';
import { useVpn } from '../vpn/VpnContext';
import { playPhoneNav } from '../audio/sounds';

export function PhoneShell() {
  const { t } = useI18n();
  const [locked, setLocked] = useState(true);
  const [route, setRoute] = useState<PhoneRoute | null>(null);
  const [recents, setRecents] = useState<PhoneAppId[]>([]);
  const [showRecents, setShowRecents] = useState(false);
  const [phone, setPhone] = useState<PhoneSettings>(DEFAULT_PHONE);
  const [now, setNow] = useState(() => new Date());
  const { connected: vpnOn } = useVpn();

  useEffect(() => {
    void loadPhoneSettings().then(setPhone);
  }, []);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const wallpaper = DEFAULT_WALLPAPER;

  const openApp = useCallback((id: PhoneAppId, params: Record<string, string> = {}) => {
    void playPhoneNav();
    setShowRecents(false);
    setRoute({ id, params });
    setRecents((prev) => [id, ...prev.filter((x) => x !== id)].slice(0, 8));
  }, []);

  const goHome = () => {
    setShowRecents(false);
    setRoute(null);
  };

  const goBack = () => {
    if (showRecents) {
      setShowRecents(false);
      return;
    }
    if (route) {
      setRoute(null);
      return;
    }
  };

  const dim = (1 - phone.brightness) * 0.7;

  const bumpBrightness = (delta: number) => {
    const next = {
      ...phone,
      brightness: Math.min(1, Math.max(0.22, phone.brightness + delta)),
    };
    setPhone(next);
    void savePhoneSettings(next);
  };

  return (
    <View style={styles.frame}>
      <View style={styles.sideLeft}>
        <Pressable
          onPress={() => bumpBrightness(0.08)}
          style={styles.sideBtn}
          accessibilityLabel="Volume +"
        />
        <Pressable
          onPress={() => bumpBrightness(-0.08)}
          style={styles.sideBtn}
          accessibilityLabel="Volume -"
        />
      </View>
      <Pressable
        onPress={() => {
          setLocked(true);
          setShowRecents(false);
          setRoute(null);
        }}
        style={styles.powerBtn}
        accessibilityLabel="Ligar / bloquear"
      />

      <View style={styles.bezel}>
      <View style={styles.screen}>
        <Image source={wallpaper} style={styles.wallpaper} resizeMode="cover" />

        <View style={styles.islandWrap} pointerEvents="none">
          <View style={styles.island}>
            <View style={styles.cameraOuter}>
              <View style={styles.cameraLens} />
              <View style={styles.cameraGlint} />
            </View>
            <View style={styles.islandSpeaker} />
          </View>
        </View>

        <View
          style={[
            styles.status,
            !locked && route ? { backgroundColor: '#0e0e12' } : null,
          ]}
        >
          <View style={styles.statusLeft}>
            <Text style={styles.carrier}>{formatPhoneTime(now)}</Text>
            {vpnOn ? <Ionicons name="key" size={12} color="#fff" /> : null}
          </View>
          <View style={styles.statusRight}>
            <Ionicons
              name={phone.cellular ? 'cellular' : 'cellular-outline'}
              size={13}
              color={phone.cellular ? '#fff' : 'rgba(255,255,255,0.35)'}
            />
            <Ionicons
              name={phone.wifi ? 'wifi' : 'wifi-outline'}
              size={13}
              color={phone.wifi ? '#fff' : 'rgba(255,255,255,0.35)'}
            />
            <Ionicons name="battery-half" size={15} color="#fff" />
          </View>
        </View>

        <View style={[styles.body, !locked && route ? { paddingTop: 38 } : null]}>
          {locked ? (
            <LockScreen onUnlock={() => setLocked(false)} />
          ) : route ? (
            <View style={styles.appLayer}>
              {renderApp(route, {
                onBack: goHome,
                openApp,
                phone,
                onPhoneChange: setPhone,
              })}
            </View>
          ) : (
            <HomeScreen onOpenApp={(id) => openApp(id)} />
          )}

          {showRecents && !locked ? (
            <View style={styles.recents}>
              <Text style={styles.recentsTitle}>Recentes</Text>
              {recents.length === 0 ? (
                <Text style={styles.recentsEmpty}>Nenhum app recente</Text>
              ) : (
                recents.map((id) => {
                  const app = phoneAppById(id);
                  if (!app) return null;
                  return (
                    <Pressable
                      key={id}
                      onPress={() => openApp(id)}
                      style={({ pressed }) => [
                        styles.recentRow,
                        pressed && styles.pressed,
                      ]}
                    >
                      <View
                        style={[styles.recentIcon, { backgroundColor: app.color }]}
                      >
                        {app.image ? (
                          <Image source={app.image} style={styles.recentImg} />
                        ) : (
                          <Ionicons name={app.icon!} size={16} color="#fff" />
                        )}
                      </View>
                      <Text style={styles.recentName}>{app.name}</Text>
                    </Pressable>
                  );
                })
              )}
            </View>
          ) : null}
        </View>

        <View style={styles.nav}>
          <Pressable
            onPress={goBack}
            style={({ pressed }) => [styles.navBtn, pressed && styles.pressed]}
            accessibilityLabel={t('common.back')}
          >
            <Ionicons
              name="play-outline"
              size={16}
              color="#fff"
              style={{ transform: [{ rotate: '180deg' }] }}
            />
          </Pressable>
          <Pressable
            onPress={() => {
              if (locked) return;
              goHome();
            }}
            style={({ pressed }) => [styles.navBtn, pressed && styles.pressed]}
            accessibilityLabel={t('phone.home')}
          >
            <View style={styles.homeDot} />
          </Pressable>
          <Pressable
            onPress={() => {
              if (locked) return;
              setShowRecents((v) => !v);
            }}
            style={({ pressed }) => [styles.navBtn, pressed && styles.pressed]}
            accessibilityLabel={t('dialer.recents')}
          >
            <View style={styles.recentsSq} />
          </Pressable>
        </View>

        {dim > 0.02 ? (
          <View
            pointerEvents="none"
            style={[styles.dim, { opacity: dim }]}
          />
        ) : null}
      </View>
      </View>
    </View>
  );
}

function renderApp(
  route: PhoneRoute,
  ctx: {
    onBack: () => void;
    openApp: (id: PhoneAppId, params?: Record<string, string>) => void;
    phone: PhoneSettings;
    onPhoneChange: (next: PhoneSettings) => void;
  },
) {
  const { onBack, openApp, phone, onPhoneChange } = ctx;
  switch (route.id) {
    case 'gallery':
      return <GalleryPhoneApp onBack={onBack} />;
    case 'phone':
      return (
        <DialerPhoneApp
          onBack={onBack}
          callName={route.params.name}
          callNumber={route.params.number}
        />
      );
    case 'contacts':
      return (
        <ContactsPhoneApp
          onBack={onBack}
          onCall={(name, number) => openApp('phone', { name, number })}
        />
      );
    case 'maps':
      return <MapsPhoneApp onBack={onBack} />;
    case 'browser':
      return <WolfBrowserApp topInset={0} onBack={onBack} />;
    case 'signal':
      return <SignalPhoneApp onBack={onBack} />;
    case 'tema':
      return <ThemesPanel mode="apps" topInset={0} onBack={onBack} />;
    case 'terminal':
      return <TerminalApp topInset={0} onBack={onBack} />;
    case 'vpn':
      return <VpnApp topInset={0} onBack={onBack} />;
    case 'settings':
      return (
        <SettingsPhoneApp
          onBack={onBack}
          phone={phone}
          onPhoneChange={onPhoneChange}
        />
      );
    default:
      return null;
  }
}

const styles = StyleSheet.create({
  frame: {
    flex: 1,
    marginHorizontal: 5,
  },
  sideLeft: {
    position: 'absolute',
    left: -5,
    top: '20%',
    zIndex: 20,
    gap: 7,
  },
  sideBtn: {
    width: 5,
    height: 28,
    borderRadius: 2,
    backgroundColor: '#2c2c30',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#4a4a50',
  },
  powerBtn: {
    position: 'absolute',
    right: -5,
    top: '26%',
    width: 5,
    height: 46,
    borderRadius: 2,
    backgroundColor: '#2c2c30',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#4a4a50',
    zIndex: 20,
  },
  bezel: {
    flex: 1,
    backgroundColor: '#050506',
    borderRadius: 38,
    padding: 9,
    borderWidth: 2.5,
    borderColor: '#1c1c20',
    overflow: 'hidden',
  },
  screen: {
    flex: 1,
    borderRadius: 30,
    overflow: 'hidden',
    backgroundColor: '#05060c',
  },
  islandWrap: {
    position: 'absolute',
    top: 7,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 12,
  },
  island: {
    width: 102,
    height: 28,
    borderRadius: 16,
    backgroundColor: '#050506',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    gap: 8,
  },
  cameraOuter: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#12151c',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraLens: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#0b1c28',
    borderWidth: 1,
    borderColor: '#1a3344',
  },
  cameraGlint: {
    position: 'absolute',
    top: 3,
    left: 4,
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: 'rgba(140, 190, 220, 0.55)',
  },
  islandSpeaker: {
    flex: 1,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#1a1a1e',
  },
  wallpaper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  status: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 40,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 4,
  },
  carrier: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  statusLeft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  body: { flex: 1 },
  appLayer: {
    flex: 1,
    backgroundColor: '#14161a',
  },
  nav: {
    height: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: '#000',
    zIndex: 5,
  },
  navBtn: {
    width: 56,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  homeDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#fff',
  },
  recentsSq: {
    width: 13,
    height: 13,
    borderWidth: 1.5,
    borderColor: '#fff',
    borderRadius: 1,
  },
  recents: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(8,8,10,0.88)',
    paddingHorizontal: 18,
    paddingTop: 44,
    zIndex: 6,
  },
  recentsTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 14,
  },
  recentsEmpty: { color: '#8e8e93', fontSize: 14 },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  recentIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  recentImg: { width: 36, height: 36 },
  recentName: { color: '#fff', fontSize: 16, fontWeight: '600' },
  dim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#000',
    zIndex: 8,
  },
  pressed: { opacity: 0.7 },
});
