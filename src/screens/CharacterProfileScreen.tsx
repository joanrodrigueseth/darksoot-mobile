import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import {
  fetchContactProfile,
  type CharacterProfile,
} from '../api/client';
import {
  bannerGradient,
  contactPhone,
  mediaEntry,
  mediaSource,
} from '../characters/assets';
import { CharacterAvatar } from '../components/CharacterAvatar';
import {
  MediaViewerModal,
  type MediaItem,
} from '../components/MediaViewerModal';
import {
  notifyError,
  notifyWarning,
} from '../notify/AppNotify';
import { formatApiError } from '../api/errors';
import { openExternalUrl } from '../linking/openExternal';
import { useAppTheme } from '../theme/ThemeContext';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'CharacterProfile'>;

const ACCENT = '#5ce1ff';
const { width: WIN_W } = Dimensions.get('window');
const BANNER_H = 160;
const AVATAR = 108;
const COLS = 3;
const CELL = WIN_W / COLS;

export function CharacterProfileScreen({ navigation, route }: Props) {
  const { contactId } = route.params;
  const { colors, scheme } = useAppTheme();
  const [profile, setProfile] = useState<CharacterProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [mediaTab, setMediaTab] = useState<'grid' | 'link'>('grid');
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      setLoading(true);
      void fetchContactProfile(contactId)
        .then((data) => {
          if (alive) setProfile(data.profile);
        })
        .catch((e) => {
          if (alive) {
            notifyError(
              'Erro',
              formatApiError(e, 'Falha ao carregar perfil'),
            );
          }
        })
        .finally(() => {
          if (alive) setLoading(false);
        });
      return () => {
        alive = false;
      };
    }, [contactId]),
  );

  const openLink = () => {
    if (!profile?.link?.trim()) return;
    void openExternalUrl(profile.link);
  };

  const onMessage = () => {
    if (!profile?.unlocked) {
      notifyWarning('Bloqueado', 'Este contato ainda não está disponível.');
      return;
    }
    const routes = navigation.getState()?.routes ?? [];
    const prev = routes[routes.length - 2];
    if (
      prev?.name === 'Chat' &&
      (prev.params as { contactId?: string } | undefined)?.contactId ===
        contactId
    ) {
      navigation.goBack();
      return;
    }
    navigation.navigate('Chat', { contactId });
  };

  const onCall = () => {
    if (!profile?.unlocked) {
      notifyWarning('Bloqueado', 'Este contato ainda não está disponível.');
      return;
    }
    navigation.navigate('Call', { contactId });
  };

  if (loading || !profile) {
    return (
      <View style={[styles.wrap, styles.center, { backgroundColor: colors.bg }]}>
        <ActivityIndicator color={ACCENT} />
      </View>
    );
  }

  const bannerColors = bannerGradient(profile.bannerKey);

  const viewableMedia = profile.mediaKeys.flatMap((key, i) => {
    const entry = mediaEntry(key);
    if (!entry) return [];
    return [
      {
        id: `${key}_${i}`,
        kind: entry.kind,
        source: entry.source,
      } satisfies MediaItem,
    ];
  });

  const openMediaAtKey = (key: string, indexInGrid: number) => {
    const entry = mediaEntry(key);
    if (!entry) return;
    const viewerIdx = viewableMedia.findIndex(
      (m) => m.id === `${key}_${indexInGrid}`,
    );
    if (viewerIdx >= 0) setViewerIndex(viewerIdx);
  };

  return (
    <View style={[styles.wrap, { backgroundColor: colors.bg }]}>
      <ScrollView bounces={false} contentContainerStyle={{ paddingBottom: 32 }}>
        <View style={[styles.bannerWrap, { backgroundColor: colors.bg }]}>
          <LinearGradient
            colors={bannerColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.banner}
          />
          <View style={[styles.topBar, { paddingTop: 4 }]}>
            <Pressable
              onPress={() => navigation.goBack()}
              hitSlop={12}
              style={styles.topBtn}
            >
              <Ionicons name="chevron-back" size={28} color="#fff" />
            </Pressable>
          </View>
        </View>

        <View style={styles.avatarRow}>
          <View
            style={[
              styles.avatarOuter,
              { borderColor: colors.bg, backgroundColor: colors.bg },
            ]}
          >
            <View style={styles.avatarInner}>
              <CharacterAvatar
                avatarKey={profile.avatarKey}
                name={profile.displayName}
                size={AVATAR}
              />
            </View>
          </View>

          <View style={styles.actionIcons}>
            <Pressable
              onPress={onMessage}
              style={({ pressed }) => [
                styles.iconBtn,
                {
                  borderColor: colors.border,
                  backgroundColor: colors.surface,
                },
                pressed && styles.pressed,
              ]}
              accessibilityLabel="Mensagem direta"
            >
              <Ionicons
                name="chatbubble-outline"
                size={24}
                color={colors.cyan}
              />
            </Pressable>
            <Pressable
              onPress={onCall}
              style={({ pressed }) => [
                styles.iconBtn,
                {
                  borderColor: colors.border,
                  backgroundColor: colors.surface,
                },
                pressed && styles.pressed,
              ]}
              accessibilityLabel="Ligar"
            >
              <Ionicons name="call-outline" size={24} color={colors.cyan} />
            </Pressable>
          </View>
        </View>

        <View style={styles.info}>
          <Text style={[styles.name, { color: colors.text }]}>
            {profile.displayName}
          </Text>
          {contactPhone(profile.id, profile.phone) ? (
            <Text style={[styles.phone, { color: colors.textMuted }]}>
              {contactPhone(profile.id, profile.phone)}
            </Text>
          ) : null}

          <View style={styles.badges}>
            {profile.zodiac ? (
              <View style={[styles.badge, { backgroundColor: colors.surfaceElevated }]}>
                <Text style={[styles.badgeSymbol, { color: colors.textMuted }]}>
                  {profile.zodiacSymbol}
                </Text>
                <Text style={[styles.badgeText, { color: colors.text }]}>
                  {profile.zodiac}
                </Text>
              </View>
            ) : null}
            {profile.pronouns ? (
              <View style={[styles.badge, { backgroundColor: colors.surfaceElevated }]}>
                <Text style={[styles.badgeText, { color: colors.text }]}>
                  {profile.pronouns}
                </Text>
              </View>
            ) : null}
            {!profile.unlocked ? (
              <View style={[styles.badge, styles.lockedBadge]}>
                <Ionicons name="lock-closed" size={12} color="#fff" />
                <Text style={styles.badgeText}>Bloqueado</Text>
              </View>
            ) : null}
          </View>

          {profile.bio.trim() ? (
            <Text style={[styles.bio, { color: colors.text }]}>{profile.bio}</Text>
          ) : null}

          {profile.link.trim() ? (
            <Pressable onPress={openLink} style={styles.linkRow}>
              <Ionicons name="link" size={16} color={colors.cyan} />
              <Text style={[styles.linkText, { color: colors.cyan }]}>
                {profile.link}
              </Text>
            </Pressable>
          ) : null}
        </View>

        <View
          style={[
            styles.mediaSection,
            { borderColor: colors.border },
          ]}
        >
          <Text style={[styles.mediaLabel, { color: colors.textMuted }]}>
            MÍDIA
          </Text>
          <View style={styles.mediaBar}>
            <Pressable onPress={() => setMediaTab('grid')} hitSlop={8}>
              <Ionicons
                name="grid"
                size={20}
                color={mediaTab === 'grid' ? colors.cyan : colors.textMuted}
              />
            </Pressable>
            <View
              style={[
                styles.mediaDivider,
                {
                  backgroundColor:
                    scheme === 'light'
                      ? 'rgba(18, 20, 26, 0.35)'
                      : 'rgba(255, 255, 255, 0.65)',
                },
              ]}
            />
            <Pressable onPress={() => setMediaTab('link')} hitSlop={8}>
              <Ionicons
                name="link"
                size={20}
                color={mediaTab === 'link' ? colors.cyan : colors.textMuted}
              />
            </Pressable>
          </View>
        </View>

        {mediaTab === 'link' ? (
          <View style={styles.linkTab}>
            {profile.link.trim() ? (
              <Pressable
                onPress={openLink}
                style={[styles.linkCard, { backgroundColor: colors.surface }]}
              >
                <Ionicons name="link" size={18} color={colors.cyan} />
                <Text style={[styles.linkCardText, { color: colors.cyan }]}>
                  {profile.link}
                </Text>
              </Pressable>
            ) : (
              <Text style={[styles.emptyMedia, { color: colors.textMuted }]}>
                Nenhum link
              </Text>
            )}
          </View>
        ) : profile.mediaKeys.length === 0 ? (
          <Text style={[styles.emptyMedia, { color: colors.textMuted }]}>
            Sem mídia ainda
          </Text>
        ) : (
          <View style={styles.grid}>
            {profile.mediaKeys.map((key, i) => {
              const src = mediaSource(key);
              const entry = mediaEntry(key);
              const openable = entry != null;
              return (
                <Pressable
                  key={`${key}_${i}`}
                  style={styles.cell}
                  disabled={!openable}
                  onPress={() => openMediaAtKey(key, i)}
                >
                  {src ? (
                    <>
                      <Image source={src} style={styles.cellImg} />
                      {entry?.kind === 'video' ? (
                        <View style={styles.playBadge}>
                          <Ionicons name="play" size={14} color="#fff" />
                        </View>
                      ) : null}
                    </>
                  ) : (
                    <LinearGradient
                      colors={['#1c1c22', '#2a2a34']}
                      style={styles.cellImg}
                    >
                      <Ionicons name="image-outline" size={28} color="#555" />
                    </LinearGradient>
                  )}
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      <MediaViewerModal
        visible={viewerIndex != null}
        items={viewableMedia}
        initialIndex={viewerIndex ?? 0}
        onClose={() => setViewerIndex(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  bannerWrap: { height: BANNER_H + 20 },
  banner: { width: '100%', height: BANNER_H },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    paddingHorizontal: 8,
  },
  topBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarRow: {
    marginTop: -AVATAR / 2 - 6,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  avatarOuter: {
    width: AVATAR + 8,
    height: AVATAR + 8,
    borderRadius: (AVATAR + 8) / 2,
    borderWidth: 3,
    borderColor: '#14161a',
    backgroundColor: '#14161a',
    overflow: 'hidden',
  },
  avatarInner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 10,
    marginTop: 32,
    paddingRight: 4,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.65 },
  info: { paddingHorizontal: 18, paddingTop: 14 },
  name: {
    fontSize: 30,
    fontWeight: '300',
    letterSpacing: 0.3,
  },
  phone: {
    fontSize: 15,
    marginTop: 6,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 14,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
  },
  lockedBadge: { backgroundColor: '#3a2030' },
  badgeSymbol: { fontSize: 13 },
  badgeText: { fontSize: 13, fontWeight: '500', color: '#e8e8ec' },
  bio: {
    fontSize: 15,
    lineHeight: 22,
    marginTop: 14,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  linkText: {
    fontSize: 15,
    textDecorationLine: 'underline',
  },
  mediaSection: {
    marginTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: '#2a2a32',
  },
  mediaLabel: {
    color: '#9a9aa0',
    fontSize: 13,
    fontWeight: '400',
    letterSpacing: 2,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 4,
  },
  mediaBar: {
    paddingHorizontal: 64,
    paddingBottom: 16,
    paddingTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  mediaDivider: {
    width: 2,
    height: 28,
    alignSelf: 'center',
    borderRadius: 1,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: {
    width: CELL,
    height: CELL,
    backgroundColor: '#1c1c1e',
  },
  cellImg: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBadge: {
    position: 'absolute',
    right: 8,
    bottom: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyMedia: {
    color: '#6a6a70',
    textAlign: 'center',
    marginTop: 36,
    fontSize: 14,
  },
  linkTab: { padding: 16 },
  linkCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#1c1c1e',
    padding: 14,
    borderRadius: 12,
  },
  linkCardText: { fontSize: 15, flex: 1 },
});
