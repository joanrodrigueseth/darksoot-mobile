import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import {
  fetchContactProfile,
  type CharacterProfile,
} from '../api/client';
import {
  avatarGradient,
  bannerGradient,
  initialsFromName,
  mediaSource,
} from '../characters/assets';
import { colors } from '../theme/colors';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'CharacterProfile'>;

const ACCENT = '#5ce1ff';
const PINK = '#ff4d9a';
const { width: WIN_W } = Dimensions.get('window');
const BANNER_H = 160;
const AVATAR = 108;
const COLS = 3;
const CELL = WIN_W / COLS;

export function CharacterProfileScreen({ navigation, route }: Props) {
  const { contactId } = route.params;
  const insets = useSafeAreaInsets();
  const [profile, setProfile] = useState<CharacterProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [mediaTab, setMediaTab] = useState<'grid' | 'link'>('grid');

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
            Alert.alert(
              'Erro',
              e instanceof Error ? e.message : 'Falha ao carregar perfil',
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

  const openLink = async () => {
    if (!profile?.link?.trim()) return;
    const raw = profile.link.trim();
    const url = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    try {
      const can = await Linking.canOpenURL(url);
      if (!can) {
        Alert.alert('Link', raw);
        return;
      }
      await Linking.openURL(url);
    } catch {
      Alert.alert('Link', raw);
    }
  };

  const onMessage = () => {
    if (!profile?.unlocked) {
      Alert.alert('Bloqueado', 'Este contato ainda não está disponível.');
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
      Alert.alert('Bloqueado', 'Este contato ainda não está disponível.');
      return;
    }
    navigation.navigate('Call', { contactId });
  };

  if (loading || !profile) {
    return (
      <View style={[styles.wrap, styles.center]}>
        <ActivityIndicator color={ACCENT} />
      </View>
    );
  }

  const initials = initialsFromName(profile.displayName);
  const bannerColors = bannerGradient(profile.bannerKey);
  const avatarColors = avatarGradient(profile.avatarKey);

  return (
    <View style={styles.wrap}>
      <ScrollView bounces={false} contentContainerStyle={{ paddingBottom: 32 }}>
        <View style={styles.bannerWrap}>
          <LinearGradient
            colors={bannerColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.banner}
          />
          <View style={[styles.topBar, { paddingTop: insets.top + 4 }]}>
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
          <View style={styles.avatarOuter}>
            <LinearGradient
              colors={avatarColors}
              style={styles.avatarInner}
            >
              <Text style={styles.initials}>{initials}</Text>
            </LinearGradient>
          </View>

          <View style={styles.actionIcons}>
            <Pressable
              onPress={onMessage}
              style={({ pressed }) => [
                styles.iconBtn,
                pressed && styles.pressed,
              ]}
              accessibilityLabel="Mensagem direta"
            >
              <Ionicons name="chatbubble-outline" size={24} color="#fff" />
            </Pressable>
            <Pressable
              onPress={onCall}
              style={({ pressed }) => [
                styles.iconBtn,
                pressed && styles.pressed,
              ]}
              accessibilityLabel="Ligar"
            >
              <Ionicons name="call-outline" size={24} color="#fff" />
            </Pressable>
          </View>
        </View>

        <View style={styles.info}>
          <Text style={styles.name}>{profile.displayName}</Text>
          {profile.phone ? (
            <Text style={styles.phone}>{profile.phone}</Text>
          ) : null}

          <View style={styles.badges}>
            {profile.zodiac ? (
              <View style={styles.badge}>
                <Text style={styles.badgeSymbol}>{profile.zodiacSymbol}</Text>
                <Text style={styles.badgeText}>{profile.zodiac}</Text>
              </View>
            ) : null}
            {profile.pronouns ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{profile.pronouns}</Text>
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
            <Text style={styles.bio}>{profile.bio}</Text>
          ) : null}

          {profile.link.trim() ? (
            <Pressable onPress={openLink} style={styles.linkRow}>
              <Ionicons name="link" size={16} color={PINK} />
              <Text style={styles.linkText}>{profile.link}</Text>
            </Pressable>
          ) : null}
        </View>

        <View style={styles.mediaBar}>
          <Text style={styles.mediaLabel}>MÍDIA</Text>
          <Pressable onPress={() => setMediaTab('grid')} hitSlop={8}>
            <Ionicons
              name="grid"
              size={20}
              color={mediaTab === 'grid' ? PINK : '#8e8e93'}
            />
          </Pressable>
          <Pressable onPress={() => setMediaTab('link')} hitSlop={8}>
            <Ionicons
              name="link"
              size={20}
              color={mediaTab === 'link' ? PINK : '#8e8e93'}
            />
          </Pressable>
        </View>

        {mediaTab === 'link' ? (
          <View style={styles.linkTab}>
            {profile.link.trim() ? (
              <Pressable onPress={openLink} style={styles.linkCard}>
                <Ionicons name="link" size={18} color={PINK} />
                <Text style={styles.linkCardText}>{profile.link}</Text>
              </Pressable>
            ) : (
              <Text style={styles.emptyMedia}>Nenhum link</Text>
            )}
          </View>
        ) : profile.mediaKeys.length === 0 ? (
          <Text style={styles.emptyMedia}>Sem mídia ainda</Text>
        ) : (
          <View style={styles.grid}>
            {profile.mediaKeys.map((key, i) => {
              const src = mediaSource(key);
              return (
                <View key={`${key}_${i}`} style={styles.cell}>
                  {src ? (
                    <Image source={src} style={styles.cellImg} />
                  ) : (
                    <LinearGradient
                      colors={['#1c1c22', '#2a2a34']}
                      style={styles.cellImg}
                    >
                      <Ionicons name="image-outline" size={28} color="#555" />
                    </LinearGradient>
                  )}
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#14161a' },
  center: { alignItems: 'center', justifyContent: 'center' },
  bannerWrap: { height: BANNER_H + 20, backgroundColor: '#0c0c10' },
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
  initials: {
    color: '#fff',
    fontSize: 34,
    fontWeight: '700',
    letterSpacing: 1,
  },
  actionIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 10,
    paddingRight: 4,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: '#3a3a40',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.65 },
  info: { paddingHorizontal: 18, paddingTop: 14 },
  name: {
    color: '#fff',
    fontSize: 30,
    fontWeight: '300',
    letterSpacing: 0.3,
  },
  phone: {
    color: '#8e8e93',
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
    backgroundColor: '#2a2a30',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
  },
  lockedBadge: { backgroundColor: '#3a2030' },
  badgeSymbol: { color: '#c8c8cc', fontSize: 13 },
  badgeText: { color: '#e8e8ec', fontSize: 13, fontWeight: '500' },
  bio: {
    color: '#e8e8ec',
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
    color: PINK,
    fontSize: 15,
    textDecorationLine: 'underline',
  },
  mediaBar: {
    marginTop: 22,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: '#2a2a32',
    gap: 18,
  },
  mediaLabel: {
    flex: 1,
    color: '#9a9aa0',
    fontSize: 13,
    fontWeight: '400',
    letterSpacing: 2,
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
  linkCardText: { color: PINK, fontSize: 15, flex: 1 },
});
