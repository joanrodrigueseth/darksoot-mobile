import React, { useEffect, useMemo, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { loadProfile } from '../../profile/storage';
import { PhoneAppHeader } from '../PhoneChrome';

type Item = { id: string; uri: string; label: string };

type Props = {
  onBack: () => void;
};

export function GalleryPhoneApp({ onBack }: Props) {
  const [items, setItems] = useState<Item[]>([]);
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  const [tab, setTab] = useState<'recent' | 'albums'>('recent');

  useEffect(() => {
    void loadProfile().then((p) => {
      const next: Item[] = [];
      if (p.avatarUri) {
        next.push({ id: 'avatar', uri: p.avatarUri, label: 'Perfil' });
      }
      p.gallery.forEach((uri, i) => {
        next.push({ id: `g_${i}`, uri, label: 'Recentes' });
      });
      setItems(next);
    });
  }, []);

  const open = openIdx != null ? items[openIdx] : null;

  const albums = useMemo(() => {
    const map = new Map<string, Item[]>();
    for (const it of items) {
      const list = map.get(it.label) ?? [];
      list.push(it);
      map.set(it.label, list);
    }
    return [...map.entries()];
  }, [items]);

  if (open) {
    return (
      <View style={styles.wrap}>
        <View style={styles.viewerTop}>
          <Pressable onPress={() => setOpenIdx(null)} style={styles.viewerBtn}>
            <Ionicons name="chevron-back" size={24} color="#fff" />
          </Pressable>
          <Text style={styles.viewerCount}>
            {(openIdx ?? 0) + 1} / {items.length}
          </Text>
          <View style={styles.viewerBtn} />
        </View>
        <Image source={{ uri: open.uri }} style={styles.full} resizeMode="contain" />
        <View style={styles.film}>
          {items.map((it, i) => (
            <Pressable key={it.id} onPress={() => setOpenIdx(i)}>
              <Image
                source={{ uri: it.uri }}
                style={[styles.filmThumb, i === openIdx && styles.filmOn]}
              />
            </Pressable>
          ))}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <PhoneAppHeader
        title="Galeria"
        onBack={onBack}
        tint="#0c0c10"
        large
        right={
          <Ionicons name="ellipsis-horizontal-circle" size={22} color="#c8c8cc" />
        }
      />
      <View style={styles.tabs}>
        <Pressable
          onPress={() => setTab('recent')}
          style={[styles.tab, tab === 'recent' && styles.tabOn]}
        >
          <Text style={[styles.tabText, tab === 'recent' && styles.tabTextOn]}>
            Recentes
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setTab('albums')}
          style={[styles.tab, tab === 'albums' && styles.tabOn]}
        >
          <Text style={[styles.tabText, tab === 'albums' && styles.tabTextOn]}>
            Álbuns
          </Text>
        </Pressable>
      </View>

      {items.length === 0 ? (
        <View style={styles.empty}>
          <View style={styles.emptyIcon}>
            <Ionicons name="images-outline" size={36} color="#b8a0d4" />
          </View>
          <Text style={styles.emptyTitle}>Nenhuma foto ainda</Text>
          <Text style={styles.emptyHint}>
            Toque na foto de perfil para adicionar imagens à galeria.
          </Text>
        </View>
      ) : tab === 'albums' ? (
        <ScrollView contentContainerStyle={styles.albumList}>
          {albums.map(([name, list]) => (
            <Pressable
              key={name}
              onPress={() => {
                const idx = items.findIndex((i) => i.id === list[0].id);
                if (idx >= 0) setOpenIdx(idx);
              }}
              style={styles.albumCard}
            >
              <Image source={{ uri: list[0].uri }} style={styles.albumCover} />
              <Text style={styles.albumName}>{name}</Text>
              <Text style={styles.albumCount}>{list.length}</Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.grid}>
          {items.map((it, i) => (
            <Pressable
              key={it.id}
              onPress={() => setOpenIdx(i)}
              style={({ pressed }) => [styles.cell, pressed && styles.pressed]}
            >
              <Image source={{ uri: it.uri }} style={styles.thumb} />
            </Pressable>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#0c0c10' },
  tabs: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 10,
    backgroundColor: '#1c1c1e',
    borderRadius: 10,
    padding: 3,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 7,
    borderRadius: 8,
  },
  tabOn: { backgroundColor: '#3a3a40' },
  tabText: { color: '#8e8e93', fontSize: 13, fontWeight: '600' },
  tabTextOn: { color: '#fff' },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 2,
  },
  cell: {
    width: '33.333%',
    aspectRatio: 1,
    padding: 1,
  },
  thumb: { width: '100%', height: '100%', backgroundColor: '#1c1c1e' },
  albumList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 14,
    gap: 14,
  },
  albumCard: { width: '46%' },
  albumCover: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 12,
    backgroundColor: '#1c1c1e',
  },
  albumName: { color: '#fff', fontWeight: '700', marginTop: 8, fontSize: 14 },
  albumCount: { color: '#8e8e93', fontSize: 12, marginTop: 2 },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 8,
  },
  emptyIcon: {
    width: 76,
    height: 76,
    borderRadius: 22,
    backgroundColor: '#1a1620',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  emptyTitle: { color: '#fff', fontSize: 18, fontWeight: '700' },
  emptyHint: { color: '#8e8e93', textAlign: 'center', fontSize: 13, lineHeight: 18 },
  viewerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 4,
    height: 44,
  },
  viewerBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewerCount: { flex: 1, textAlign: 'center', color: '#fff', fontWeight: '600' },
  full: { flex: 1, width: '100%', backgroundColor: '#000' },
  film: {
    flexDirection: 'row',
    gap: 6,
    padding: 10,
    justifyContent: 'center',
  },
  filmThumb: {
    width: 44,
    height: 44,
    borderRadius: 6,
    opacity: 0.45,
  },
  filmOn: { opacity: 1, borderWidth: 2, borderColor: '#fff' },
  pressed: { opacity: 0.85 },
});
