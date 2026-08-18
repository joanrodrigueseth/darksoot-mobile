import React, { useMemo, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { PhoneAppHeader } from '../PhoneChrome';
import { useI18n } from '../../i18n/I18nContext';
import type { UiKey } from '../../i18n/ui';

type Pin = {
  id: string;
  nameKey: UiKey;
  hintKey: UiKey;
  x: number;
  y: number;
};

const PINS: Pin[] = [
  { id: 'forest', nameKey: 'maps.forest', hintKey: 'maps.forestHint', x: 28, y: 38 },
  { id: 'diner', nameKey: 'maps.diner', hintKey: 'maps.dinerHint', x: 62, y: 30 },
  { id: 'cabin', nameKey: 'maps.cabin', hintKey: 'maps.cabinHint', x: 44, y: 58 },
  { id: 'tower', nameKey: 'maps.tower', hintKey: 'maps.towerHint', x: 74, y: 62 },
  { id: 'school', nameKey: 'maps.school', hintKey: 'maps.schoolHint', x: 22, y: 70 },
];

type Props = {
  onBack: () => void;
};

export function MapsPhoneApp({ onBack }: Props) {
  const { t } = useI18n();
  const [active, setActive] = useState<Pin | null>(PINS[2]);
  const [query, setQuery] = useState('');
  const [follow, setFollow] = useState(false);

  const pins = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return PINS;
    return PINS.filter((p) => t(p.nameKey).toLowerCase().includes(q));
  }, [query, t]);

  return (
    <View style={styles.wrap}>
      <PhoneAppHeader title={t('app.maps')} onBack={onBack} tint="#101820" />
      <View style={styles.map}>
        <LinearGradient
          colors={['#1a2e28', '#24362c', '#1c2a24', '#15201c']}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.water} />
        <View style={styles.parkA} />
        <View style={styles.parkB} />
        <View style={[styles.road, styles.roadH1]} />
        <View style={[styles.road, styles.roadH2]} />
        <View style={[styles.road, styles.roadV1]} />
        <View style={[styles.road, styles.roadV2]} />
        <View style={[styles.road, styles.roadD]} />
        <View style={styles.blockA} />
        <View style={styles.blockB} />

        {pins.map((pin) => {
          const on = active?.id === pin.id;
          return (
            <Pressable
              key={pin.id}
              onPress={() => setActive(pin)}
              style={[styles.pin, { left: `${pin.x}%`, top: `${pin.y}%` }]}
            >
              <View style={[styles.pinHead, on && styles.pinHeadOn]}>
                <Ionicons name="location" size={on ? 22 : 18} color="#fff" />
              </View>
              {on ? <Text style={styles.pinLabel}>{t(pin.nameKey)}</Text> : null}
            </Pressable>
          );
        })}

        {follow ? <View style={styles.you} /> : null}

        <View style={styles.searchBar}>
          <Ionicons name="search" size={16} color="#8e8e93" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t('maps.search')}
            placeholderTextColor="#6d6d72"
            style={styles.searchInput}
          />
        </View>

        <Pressable
          onPress={() => setFollow((v) => !v)}
          style={[styles.fab, follow && styles.fabOn]}
        >
          <Ionicons
            name="navigate"
            size={18}
            color={follow ? '#0a0a0c' : '#5ac8fa'}
          />
        </Pressable>
      </View>

      {active ? (
        <View style={styles.card}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>{t(active.nameKey)}</Text>
            <Text style={styles.cardHint}>{t(active.hintKey)}</Text>
          </View>
          <View style={styles.goBtn}>
            <Ionicons name="navigate" size={16} color="#0a0a0c" />
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#101418' },
  map: { flex: 1, overflow: 'hidden' },
  water: {
    position: 'absolute',
    left: '58%',
    top: '8%',
    width: '50%',
    height: '28%',
    borderRadius: 80,
    backgroundColor: '#1a3848',
    opacity: 0.7,
  },
  parkA: {
    position: 'absolute',
    left: '8%',
    top: '22%',
    width: 90,
    height: 70,
    borderRadius: 40,
    backgroundColor: '#2a4a34',
  },
  parkB: {
    position: 'absolute',
    right: '12%',
    bottom: '22%',
    width: 70,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#2a4a34',
  },
  road: {
    position: 'absolute',
    backgroundColor: 'rgba(90, 100, 80, 0.55)',
  },
  roadH1: { top: '42%', left: '4%', right: '4%', height: 7, borderRadius: 3 },
  roadH2: { top: '64%', left: '10%', right: '18%', height: 5, borderRadius: 3 },
  roadV1: { left: '38%', top: '14%', bottom: '12%', width: 6, borderRadius: 3 },
  roadV2: { left: '68%', top: '28%', bottom: '20%', width: 4, borderRadius: 2 },
  roadD: {
    top: '30%',
    left: '16%',
    width: '62%',
    height: 4,
    borderRadius: 2,
    transform: [{ rotate: '16deg' }],
  },
  blockA: {
    position: 'absolute',
    left: '18%',
    top: '46%',
    width: 48,
    height: 32,
    borderRadius: 4,
    backgroundColor: 'rgba(40,48,42,0.7)',
  },
  blockB: {
    position: 'absolute',
    left: '46%',
    top: '48%',
    width: 56,
    height: 40,
    borderRadius: 4,
    backgroundColor: 'rgba(40,48,42,0.7)',
  },
  pin: {
    position: 'absolute',
    marginLeft: -14,
    marginTop: -28,
    alignItems: 'center',
  },
  pinHead: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#ff3b30',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 4,
    elevation: 3,
  },
  pinHeadOn: { backgroundColor: '#5ac8fa', transform: [{ scale: 1.12 }] },
  pinLabel: {
    marginTop: 4,
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowRadius: 4,
  },
  you: {
    position: 'absolute',
    left: '48%',
    top: '52%',
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#2b7fff',
    borderWidth: 3,
    borderColor: '#fff',
  },
  searchBar: {
    position: 'absolute',
    top: 10,
    left: 12,
    right: 12,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(20,24,28,0.92)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 8,
  },
  searchInput: { flex: 1, color: '#fff', fontSize: 14, padding: 0 },
  fab: {
    position: 'absolute',
    right: 12,
    bottom: 14,
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#1c2428',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabOn: { backgroundColor: '#5ac8fa' },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#161e22',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#2a3438',
  },
  cardTitle: { color: '#fff', fontSize: 16, fontWeight: '700' },
  cardHint: { color: '#9aa4a8', fontSize: 13, marginTop: 4 },
  goBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#5ac8fa',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
