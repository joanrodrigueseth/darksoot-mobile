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
import { PhoneAppHeader } from '../PhoneChrome';
import { useI18n } from '../../i18n/I18nContext';
import {
  loadReceivedChatMedia,
  type ReceivedChatMedia,
} from '../../chat/receivedMedia';
import {
  MediaViewerModal,
  type MediaItem,
} from '../../components/MediaViewerModal';

type Props = {
  onBack: () => void;
};

export function GalleryPhoneApp({ onBack }: Props) {
  const { t } = useI18n();
  const [items, setItems] = useState<ReceivedChatMedia[]>([]);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [tab, setTab] = useState<'recent' | 'albums'>('recent');

  useEffect(() => {
    let alive = true;
    void loadReceivedChatMedia().then((next) => {
      if (alive) setItems(next);
    });
    return () => {
      alive = false;
    };
  }, []);

  const viewerItems: MediaItem[] = useMemo(
    () =>
      items.map((it) => ({
        id: it.id,
        kind: it.kind,
        source: it.source,
      })),
    [items],
  );

  const albums = useMemo(() => {
    const map = new Map<string, ReceivedChatMedia[]>();
    for (const it of items) {
      const list = map.get(it.album) ?? [];
      list.push(it);
      map.set(it.album, list);
    }
    return [...map.entries()];
  }, [items]);

  return (
    <View style={styles.wrap}>
      <PhoneAppHeader
        title={t('app.gallery')}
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
            {t('gallery.recent')}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setTab('albums')}
          style={[styles.tab, tab === 'albums' && styles.tabOn]}
        >
          <Text style={[styles.tabText, tab === 'albums' && styles.tabTextOn]}>
            {t('gallery.albums')}
          </Text>
        </Pressable>
      </View>

      {items.length === 0 ? (
        <View style={styles.empty}>
          <View style={styles.emptyIcon}>
            <Ionicons name="images-outline" size={36} color="#b8a0d4" />
          </View>
          <Text style={styles.emptyTitle}>{t('gallery.emptyTitle')}</Text>
          <Text style={styles.emptyHint}>{t('gallery.emptyHint')}</Text>
        </View>
      ) : tab === 'albums' ? (
        <ScrollView contentContainerStyle={styles.albumList}>
          {albums.map(([name, list]) => (
            <Pressable
              key={name}
              onPress={() => {
                const idx = items.findIndex((i) => i.id === list[0].id);
                if (idx >= 0) setViewerIndex(idx);
              }}
              style={styles.albumCard}
            >
              <Image source={list[0].thumb} style={styles.albumCover} />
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
              onPress={() => setViewerIndex(i)}
              style={({ pressed }) => [styles.cell, pressed && styles.pressed]}
            >
              <Image source={it.thumb} style={styles.thumb} />
              {it.kind === 'video' ? (
                <View style={styles.playBadge}>
                  <Ionicons name="play" size={12} color="#fff" />
                </View>
              ) : null}
            </Pressable>
          ))}
        </ScrollView>
      )}

      <MediaViewerModal
        visible={viewerIndex != null}
        items={viewerItems}
        initialIndex={viewerIndex ?? 0}
        onClose={() => setViewerIndex(null)}
      />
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
  playBadge: {
    position: 'absolute',
    right: 6,
    bottom: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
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
  emptyHint: {
    color: '#8e8e93',
    textAlign: 'center',
    fontSize: 13,
    lineHeight: 18,
  },
  pressed: { opacity: 0.85 },
});
