import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useI18n } from '../../i18n/I18nContext';

const KEYS: { d: string; l: string }[][] = [
  [
    { d: '1', l: '' },
    { d: '2', l: 'ABC' },
    { d: '3', l: 'DEF' },
  ],
  [
    { d: '4', l: 'GHI' },
    { d: '5', l: 'JKL' },
    { d: '6', l: 'MNO' },
  ],
  [
    { d: '7', l: 'PQRS' },
    { d: '8', l: 'TUV' },
    { d: '9', l: 'WXYZ' },
  ],
  [
    { d: '*', l: '' },
    { d: '0', l: '+' },
    { d: '#', l: '' },
  ],
];

type Recent = { id: string; who: string; number: string; at: string };

type Props = {
  onBack: () => void;
  callName?: string;
  callNumber?: string;
};

function nowLabel() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function DialerPhoneApp({ onBack, callName, callNumber }: Props) {
  const { t } = useI18n();
  const [digits, setDigits] = useState(callNumber ?? '');
  const [calling, setCalling] = useState(Boolean(callName || callNumber));
  const [tab, setTab] = useState<'recents' | 'keypad'>('keypad');
  const [recents, setRecents] = useState<Recent[]>([]);
  const [speaker, setSpeaker] = useState(false);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    if (callNumber) setDigits(callNumber);
    if (callName || callNumber) setCalling(true);
  }, [callName, callNumber]);

  const displayName = useMemo(() => {
    if (callName) return callName;
    return digits || t('dialer.unknown');
  }, [callName, digits, t]);

  const startCall = (who: string, number: string) => {
    if (!number && !who) return;
    setDigits(number);
    setCalling(true);
    setRecents((r) => [
      {
        id: `${Date.now()}`,
        who: who || number,
        number,
        at: nowLabel(),
      },
      ...r,
    ].slice(0, 12));
  };

  if (calling) {
    return (
      <View style={styles.wrap}>
        <LinearGradient
          colors={['#16301c', '#0d1812', '#0a0c0e']}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.callBody}>
          <Text style={styles.callLabel}>
            {muted ? t('dialer.micOff') : t('call.calling')}
          </Text>
          <View style={styles.avatarRing}>
            <View style={styles.avatar}>
              <Ionicons name="person" size={40} color="#fff" />
            </View>
          </View>
          <Text style={styles.callName}>{displayName}</Text>
          {digits ? <Text style={styles.callNum}>{digits}</Text> : null}
        </View>
        <View style={styles.callActions}>
          <CallTool
            icon={muted ? 'mic-off' : 'mic'}
            label={t('dialer.mute')}
            on={muted}
            onPress={() => setMuted((v) => !v)}
          />
          <CallTool
            icon="keypad"
            label={t('dialer.keypad')}
            on={false}
            onPress={() => {}}
          />
          <CallTool
            icon={speaker ? 'volume-high' : 'volume-medium'}
            label={t('dialer.speaker')}
            on={speaker}
            onPress={() => setSpeaker((v) => !v)}
          />
        </View>
        <Pressable
          onPress={() => {
            setCalling(false);
            setMuted(false);
            setSpeaker(false);
            if (callName) onBack();
          }}
          style={({ pressed }) => [styles.hang, pressed && styles.pressed]}
        >
          <Ionicons name="call" size={26} color="#fff" />
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.topTabs}>
        <Pressable onPress={() => setTab('recents')} style={styles.topTab}>
          <Text style={[styles.topTabText, tab === 'recents' && styles.topTabOn]}>
            {t('dialer.recents')}
          </Text>
        </Pressable>
        <Pressable onPress={() => setTab('keypad')} style={styles.topTab}>
          <Text style={[styles.topTabText, tab === 'keypad' && styles.topTabOn]}>
            {t('dialer.keypad')}
          </Text>
        </Pressable>
      </View>

      {tab === 'recents' ? (
        recents.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="time-outline" size={36} color="#5a6" />
            <Text style={styles.emptyTitle}>{t('dialer.noCalls')}</Text>
            <Text style={styles.emptyHint}>{t('dialer.empty')}</Text>
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.recentList}>
            {recents.map((r) => (
              <Pressable
                key={r.id}
                onPress={() => startCall(r.who, r.number)}
                style={styles.recentRow}
              >
                <View style={styles.recentAvatar}>
                  <Ionicons name="call" size={16} color="#34c759" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.recentWho}>{r.who}</Text>
                  <Text style={styles.recentMeta}>{t('dialer.outgoing')} · {r.at}</Text>
                </View>
                <Ionicons name="information-circle-outline" size={20} color="#8e8e93" />
              </Pressable>
            ))}
          </ScrollView>
        )
      ) : (
        <>
          <View style={styles.numberWrap}>
            <Text style={styles.number} numberOfLines={1}>
              {digits || ' '}
            </Text>
            {digits.length >= 3 ? (
              <Text style={styles.addHint}>{t('dialer.addNumber')}</Text>
            ) : null}
          </View>
          <View style={styles.pad}>
            {KEYS.map((row) => (
              <View key={row.map((k) => k.d).join()} style={styles.row}>
                {row.map((k) => (
                  <Pressable
                    key={k.d}
                    onPress={() => setDigits((d) => (d + k.d).slice(0, 16))}
                    style={({ pressed }) => [styles.key, pressed && styles.keyPressed]}
                  >
                    <Text style={styles.keyText}>{k.d}</Text>
                    {k.l ? <Text style={styles.keyLetters}>{k.l}</Text> : null}
                  </Pressable>
                ))}
              </View>
            ))}
          </View>
          <View style={styles.actions}>
            <View style={styles.sideBtn} />
            <Pressable
              onPress={() => startCall(displayName, digits)}
              style={({ pressed }) => [
                styles.callBtn,
                !digits && styles.disabled,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons name="call" size={26} color="#fff" />
            </Pressable>
            <Pressable
              onPress={() => setDigits((d) => d.slice(0, -1))}
              onLongPress={() => setDigits('')}
              style={styles.sideBtn}
            >
              {digits ? (
                <Ionicons name="backspace-outline" size={26} color="#c8c8cc" />
              ) : null}
            </Pressable>
          </View>
        </>
      )}
    </View>
  );
}

function CallTool({
  icon,
  label,
  on,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  on: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={styles.tool}>
      <View style={[styles.toolIcon, on && styles.toolOn]}>
        <Ionicons name={icon} size={20} color={on ? '#0a0a0c' : '#fff'} />
      </View>
      <Text style={styles.toolLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#0e1012' },
  topTabs: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 22,
    paddingTop: 10,
    paddingBottom: 6,
  },
  topTab: { paddingVertical: 6 },
  topTabText: { color: '#8e8e93', fontSize: 16, fontWeight: '600' },
  topTabOn: { color: '#34c759' },
  numberWrap: {
    minHeight: 78,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  number: {
    color: '#fff',
    fontSize: 32,
    fontWeight: '300',
    letterSpacing: 1.6,
  },
  addHint: { color: '#34c759', fontSize: 13, marginTop: 6, fontWeight: '600' },
  pad: { paddingHorizontal: 28, gap: 12, marginTop: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  key: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#2c2e32',
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyPressed: { backgroundColor: '#48484e' },
  keyText: { color: '#fff', fontSize: 28, fontWeight: '400', lineHeight: 30 },
  keyLetters: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.4,
    marginTop: -1,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 36,
    paddingTop: 18,
    paddingBottom: 12,
  },
  callBtn: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#34c759',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hang: {
    alignSelf: 'center',
    marginBottom: 28,
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#ff3b30',
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '135deg' }],
  },
  sideBtn: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { opacity: 0.35 },
  pressed: { opacity: 0.8 },
  callBody: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingTop: 24,
  },
  callLabel: { color: 'rgba(255,255,255,0.65)', fontSize: 14 },
  avatarRing: {
    padding: 4,
    borderRadius: 56,
    borderWidth: 2,
    borderColor: 'rgba(52,199,89,0.45)',
    marginVertical: 10,
  },
  avatar: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: '#1e3324',
    alignItems: 'center',
    justifyContent: 'center',
  },
  callName: { color: '#fff', fontSize: 26, fontWeight: '700' },
  callNum: { color: 'rgba(255,255,255,0.55)', fontSize: 15 },
  callActions: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    paddingBottom: 22,
  },
  tool: { alignItems: 'center', gap: 8, width: 80 },
  toolIcon: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolOn: { backgroundColor: '#fff' },
  toolLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 11 },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 28,
  },
  emptyTitle: { color: '#fff', fontSize: 17, fontWeight: '700' },
  emptyHint: { color: '#8e8e93', textAlign: 'center', fontSize: 13 },
  recentList: { paddingVertical: 8 },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#222',
  },
  recentAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#1a2a1c',
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentWho: { color: '#fff', fontSize: 16, fontWeight: '600' },
  recentMeta: { color: '#8e8e93', fontSize: 12, marginTop: 2 },
});
