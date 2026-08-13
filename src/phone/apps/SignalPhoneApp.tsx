import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PhoneAppHeader } from '../PhoneChrome';

type Channel = {
  id: string;
  freq: string;
  name: string;
  locked?: boolean;
  log: string[];
};

const CHANNELS: Channel[] = [
  {
    id: 'fm',
    freq: '87.9 FM',
    name: 'Rádio Soot',
    log: [
      '…estática…',
      '“Se estiver ouvindo isto, não volte para a cabana.”',
      'Sinal caiu. Ruído branco.',
    ],
  },
  {
    id: 'walk',
    freq: '462.55',
    name: 'Walkie',
    log: [
      'LOWE: chegou o pacote?',
      '??? : pendrive ainda criptografado.',
      'Canal ocupado.',
    ],
  },
  {
    id: 'uplink',
    freq: 'UPLINK-1',
    name: 'Uplink',
    locked: true,
    log: ['[criptografado]', 'handshake recusado', 'use o minigame DECRYPT'],
  },
  {
    id: 'ghost',
    freq: '13.13',
    name: 'Desconhecido',
    log: ['ping… ping…', 'ruby?', '…'],
  },
];

type Props = {
  onBack: () => void;
};

export function SignalPhoneApp({ onBack }: Props) {
  const [active, setActive] = useState(CHANNELS[0]);
  const scan = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scan, {
          toValue: 1,
          duration: 1600,
          useNativeDriver: true,
        }),
        Animated.timing(scan, {
          toValue: 0,
          duration: 1600,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [scan]);

  const translateY = scan.interpolate({
    inputRange: [0, 1],
    outputRange: [4, 88],
  });

  return (
    <View style={styles.wrap}>
      <PhoneAppHeader title="Sinal" onBack={onBack} tint="#1a1a1c" />
      <View style={styles.radar}>
        <View style={styles.radarInner}>
          <View style={styles.ring} />
          <View style={[styles.ring, styles.ringMid]} />
          <Animated.View style={[styles.scan, { transform: [{ translateY }] }]} />
          <Ionicons name="sparkles" size={22} color="#c5dce8" />
        </View>
        <Text style={styles.tuned}>
          {active.freq} · {active.name}
        </Text>
      </View>
      <ScrollView contentContainerStyle={styles.list}>
        {CHANNELS.map((ch) => {
          const on = ch.id === active.id;
          return (
            <Pressable
              key={ch.id}
              onPress={() => setActive(ch)}
              style={[styles.ch, on && styles.chOn]}
            >
              <View style={styles.chTop}>
                <Text style={[styles.freq, on && styles.onText]}>{ch.freq}</Text>
                {ch.locked ? (
                  <Ionicons name="lock-closed" size={14} color="#8e8e93" />
                ) : null}
              </View>
              <Text style={styles.chName}>{ch.name}</Text>
            </Pressable>
          );
        })}
        <View style={styles.log}>
          {active.log.map((line, i) => (
            <Text key={i} style={styles.logLine}>
              {line}
            </Text>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#0c0c0e' },
  radar: {
    alignItems: 'center',
    paddingVertical: 16,
    gap: 10,
  },
  radarInner: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#141418',
    borderWidth: 1,
    borderColor: '#2a2a30',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  ring: {
    position: 'absolute',
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 1,
    borderColor: 'rgba(197, 220, 232, 0.2)',
  },
  ringMid: { width: 56, height: 56, borderRadius: 28 },
  scan: {
    position: 'absolute',
    left: 8,
    right: 8,
    height: 2,
    backgroundColor: 'rgba(92, 225, 255, 0.65)',
  },
  tuned: { color: '#c5dce8', fontSize: 12, fontWeight: '600' },
  list: { paddingHorizontal: 12, paddingBottom: 20, gap: 8 },
  ch: {
    backgroundColor: '#16161a',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#222',
  },
  chOn: { borderColor: '#5ce1ff' },
  chTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  freq: { color: '#fff', fontWeight: '700', fontSize: 15 },
  onText: { color: '#5ce1ff' },
  chName: { color: '#8e8e93', marginTop: 3, fontSize: 12 },
  log: {
    marginTop: 8,
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#101014',
    gap: 6,
  },
  logLine: {
    color: '#9aa0a8',
    fontSize: 12,
    fontFamily: 'monospace',
  },
});
