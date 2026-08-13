import React, { useCallback, useRef, useState } from 'react';
import {
  Alert,
  Dimensions,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import {
  DEFAULT_PROFILE,
  loadProfile,
  saveProfile,
  type UserProfile,
} from '../profile/storage';
import { updateDisplayName } from '../api/client';
import { formatApiError } from '../api/errors';
import { openExternalUrl } from '../linking/openExternal';
import {
  notifyError,
  notifySuccess,
  notifyWarning,
} from '../notify/AppNotify';
import { colors } from '../theme/colors';
import { loadWallet, purchaseCover, type WalletState } from '../themes/storage';
import { useAppTheme } from '../theme/ThemeContext';
import {
  getProfileCover,
  type CoverId,
  type ProfileCover,
} from '../covers/catalog';
import {
  guessMediaKind,
  MediaViewerModal,
  type MediaItem,
} from './MediaViewerModal';
import { CoverPickerModal } from './CoverPickerModal';

const ACCENT = '#5ce1ff';
const { width: WIN_W } = Dimensions.get('window');
const BANNER_H = 168;
const AVATAR = 128;
const COLS = 3;
const CELL = WIN_W / COLS;

async function pickMedia(
  opts: { square?: boolean; allowVideo?: boolean } = {},
): Promise<{ uri: string; kind: 'image' | 'video' } | null> {
  const { square = true, allowVideo = false } = opts;
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    notifyWarning(
      'Permissão necessária',
      'Permita acesso à galeria para escolher fotos e vídeos.',
    );
    return null;
  }
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: allowVideo ? ['images', 'videos'] : ['images'],
    quality: 0.85,
    allowsEditing: !allowVideo,
    aspect: square ? [1, 1] : [16, 9],
    videoMaxDuration: 60,
  });
  if (result.canceled || !result.assets[0]?.uri) return null;
  const asset = result.assets[0];
  const kind =
    asset.type === 'video' || guessMediaKind(asset.uri) === 'video'
      ? 'video'
      : 'image';
  return { uri: asset.uri, kind };
}

type Props = {
  /** Mostra botão voltar (quando aberto via stack). */
  showBack?: boolean;
  onBack?: () => void;
};

export function ProfilePanel({ showBack, onBack }: Props) {
  const { colors: theme } = useAppTheme();
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [gems, setGems] = useState(0);
  const [ownedCoverIds, setOwnedCoverIds] = useState<CoverId[]>([]);
  const [coverPickerOpen, setCoverPickerOpen] = useState(false);
  const [viewer, setViewer] = useState<{
    items: MediaItem[];
    index: number;
  } | null>(null);
  const syncedNameRef = useRef(DEFAULT_PROFILE.displayName);

  const reload = useCallback(() => {
    void Promise.all([loadProfile(), loadWallet()]).then(([p, w]) => {
      setProfile(p);
      syncedNameRef.current = p.displayName;
      setGems(w.gems);
      setOwnedCoverIds(w.ownedCoverIds);
    });
  }, []);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  const persist = async (next: UserProfile, opts?: { syncName?: boolean }) => {
    setProfile(next);
    setSaving(true);
    try {
      await saveProfile(next);
      const name = next.displayName.trim() || DEFAULT_PROFILE.displayName;
      if (opts?.syncName !== false && name !== syncedNameRef.current) {
        await updateDisplayName(name);
        syncedNameRef.current = name;
      }
    } catch (e) {
      notifyError('Erro', formatApiError(e, 'Falha ao salvar'));
    } finally {
      setSaving(false);
    }
  };

  const onPickAvatar = async () => {
    const picked = await pickMedia({ square: true, allowVideo: false });
    if (!picked) return;
    await persist({ ...profile, avatarUri: picked.uri }, { syncName: false });
  };

  const applyWallet = (w: WalletState) => {
    setGems(w.gems);
    setOwnedCoverIds(w.ownedCoverIds);
  };

  const onSelectCover = async (cover: ProfileCover) => {
    const owned = ownedCoverIds.includes(cover.id);
    if (!owned) {
      const result = await purchaseCover(cover.id, cover.priceGems);
      if (!result.ok) {
        notifyWarning(
          'Gemas insuficientes',
          `Esta capa custa ${cover.priceGems} gemas. Você tem ${result.wallet.gems}.`,
        );
        return;
      }
      applyWallet(result.wallet);
      if (!result.alreadyOwned) {
        notifySuccess('Compra efetuada', 'Capa aplicada ao perfil.');
      }
    }
    await persist(
      { ...profile, bannerCoverId: cover.id, bannerUri: null },
      { syncName: false },
    );
    setCoverPickerOpen(false);
  };

  const onAddPhoto = async () => {
    if (profile.gallery.length >= 12) {
      notifyWarning('Limite', 'Você pode adicionar até 12 itens de mídia.');
      return;
    }
    const picked = await pickMedia({ square: true, allowVideo: true });
    if (!picked) return;
    await persist(
      { ...profile, gallery: [...profile.gallery, picked.uri] },
      { syncName: false },
    );
  };

  const onRemovePhoto = (uri: string) => {
    Alert.alert('Remover mídia', 'Tirar este item da galeria?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Remover',
        style: 'destructive',
        onPress: () => {
          void persist(
            {
              ...profile,
              gallery: profile.gallery.filter((g) => g !== uri),
            },
            { syncName: false },
          );
        },
      },
    ]);
  };

  const galleryItems: MediaItem[] = profile.gallery.map((uri, i) => ({
    id: `gallery_${i}_${uri}`,
    kind: guessMediaKind(uri),
    source: uri,
  }));

  const openGalleryAt = (uri: string) => {
    const idx = profile.gallery.indexOf(uri);
    if (idx >= 0) setViewer({ items: galleryItems, index: idx });
  };

  const openUri = (uri: string | null) => {
    if (!uri) return;
    setViewer({
      items: [
        {
          id: uri,
          kind: guessMediaKind(uri),
          source: uri,
        },
      ],
      index: 0,
    });
  };

  const onBannerPress = () => {
    setCoverPickerOpen(true);
  };

  const onAvatarPress = () => {
    if (editing || !profile.avatarUri) {
      void onPickAvatar();
      return;
    }
    openUri(profile.avatarUri);
  };

  return (
    <View style={[styles.wrap, { backgroundColor: theme.bg }]}>
      <ScrollView
        bounces={false}
        contentContainerStyle={{
          paddingBottom: 28,
        }}
      >
        {/* Banner */}
        <Pressable
          onPress={onBannerPress}
          style={[styles.bannerWrap, { backgroundColor: theme.bg }]}
        >
          {getProfileCover(profile.bannerCoverId) ? (
            <Image
              source={getProfileCover(profile.bannerCoverId)!.image}
              style={styles.banner}
            />
          ) : profile.bannerUri ? (
            <Image source={{ uri: profile.bannerUri }} style={styles.banner} />
          ) : (
            <LinearGradient
              colors={['#2a1830', '#1a1028', '#0e1620']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.banner}
            >
              <Ionicons name="image-outline" size={28} color="#ffffff66" />
              <Text style={styles.bannerHint}>Toque para alterar capa</Text>
            </LinearGradient>
          )}

          <View style={[styles.topBar, { paddingTop: 6 }]}>
            {showBack ? (
              <Pressable onPress={onBack} hitSlop={12} style={styles.topBtn}>
                <Ionicons name="chevron-back" size={28} color="#fff" />
              </Pressable>
            ) : (
              <View style={styles.topBtn} />
            )}
            <View style={styles.currency}>
              <Ionicons name="diamond" size={16} color={ACCENT} />
              <Text style={styles.currencyText}>{gems}</Text>
            </View>
          </View>
        </Pressable>

        {/* Avatar sobreposto */}
        <View style={styles.avatarRow}>
          <Pressable onPress={onAvatarPress} style={styles.avatarWrap}>
            <View style={[styles.avatarOuter, { backgroundColor: theme.bg }]}>
              <View
                style={[styles.avatarInner, { backgroundColor: theme.surface }]}
              >
                {profile.avatarUri ? (
                  <Image
                    source={{ uri: profile.avatarUri }}
                    style={styles.avatarImg}
                  />
                ) : (
                  <View style={styles.avatarPlaceholder}>
                    <Ionicons name="person" size={52} color="#9a9aa0" />
                  </View>
                )}
              </View>
            </View>
            <Pressable
              onPress={() => void onPickAvatar()}
              style={[styles.cameraBadge, { borderColor: theme.bg }]}
              hitSlop={8}
              accessibilityLabel="Trocar foto"
            >
              <Ionicons name="camera" size={14} color="#fff" />
            </Pressable>
          </Pressable>

          <Pressable
            onPress={() => setEditing((v) => !v)}
            style={styles.editBtn}
          >
            <Ionicons
              name={editing ? 'checkmark' : 'create-outline'}
              size={18}
              color={ACCENT}
            />
            <Text style={styles.editText}>
              {editing ? (saving ? 'Salvando…' : 'Pronto') : 'Editar'}
            </Text>
          </Pressable>
        </View>

        <View style={styles.info}>
          {editing ? (
            <>
              <TextInput
                style={styles.nameInput}
                value={profile.displayName}
                onChangeText={(displayName) =>
                  setProfile((p) => ({ ...p, displayName }))
                }
                onBlur={() => void persist(profile)}
                placeholder="Seu nome"
                placeholderTextColor={colors.textMuted}
                maxLength={32}
              />
              <TextInput
                style={styles.fieldInput}
                value={profile.phone}
                onChangeText={(phone) => setProfile((p) => ({ ...p, phone }))}
                onBlur={() => void persist(profile, { syncName: false })}
                placeholder="Telefone"
                placeholderTextColor={colors.textMuted}
                keyboardType="phone-pad"
                maxLength={24}
              />
              <View style={styles.editRow}>
                <TextInput
                  style={[styles.fieldInput, styles.halfField]}
                  value={profile.zodiac}
                  onChangeText={(zodiac) =>
                    setProfile((p) => ({ ...p, zodiac }))
                  }
                  onBlur={() => void persist(profile, { syncName: false })}
                  placeholder="Signo"
                  placeholderTextColor={colors.textMuted}
                  maxLength={20}
                />
                <TextInput
                  style={[styles.fieldInput, styles.symbolField]}
                  value={profile.zodiacSymbol}
                  onChangeText={(zodiacSymbol) =>
                    setProfile((p) => ({ ...p, zodiacSymbol }))
                  }
                  onBlur={() => void persist(profile, { syncName: false })}
                  placeholder="♏"
                  placeholderTextColor={colors.textMuted}
                  maxLength={2}
                />
              </View>
              <TextInput
                style={styles.fieldInput}
                value={profile.pronouns}
                onChangeText={(pronouns) =>
                  setProfile((p) => ({ ...p, pronouns }))
                }
                onBlur={() => void persist(profile, { syncName: false })}
                placeholder="Pronomes (ex.: She / Her)"
                placeholderTextColor={colors.textMuted}
                maxLength={24}
              />
              <TextInput
                style={styles.bioInput}
                value={profile.bio}
                onChangeText={(bio) => setProfile((p) => ({ ...p, bio }))}
                onBlur={() => void persist(profile, { syncName: false })}
                placeholder="Escreva um recado…"
                placeholderTextColor={colors.textMuted}
                multiline
                maxLength={140}
              />
              <View style={styles.linkRow}>
                <Ionicons name="link" size={16} color={theme.cyan} />
                <TextInput
                  style={[styles.linkInput, { color: theme.cyan }]}
                  value={profile.link}
                  onChangeText={(link) => setProfile((p) => ({ ...p, link }))}
                  onBlur={() => void persist(profile, { syncName: false })}
                  placeholder="seu.link"
                  placeholderTextColor={colors.textMuted}
                  autoCapitalize="none"
                  maxLength={80}
                />
              </View>
            </>
          ) : (
            <>
              <Text style={styles.name}>{profile.displayName || 'Mc'}</Text>
              {profile.phone.trim() ? (
                <Text style={styles.phone}>{profile.phone}</Text>
              ) : null}
              {(profile.zodiac.trim() || profile.pronouns.trim()) && (
                <View style={styles.badges}>
                  {profile.zodiac.trim() ? (
                    <View style={styles.badge}>
                      {profile.zodiacSymbol.trim() ? (
                        <Text style={styles.badgeSymbol}>
                          {profile.zodiacSymbol}
                        </Text>
                      ) : null}
                      <Text style={styles.badgeText}>{profile.zodiac}</Text>
                    </View>
                  ) : null}
                  {profile.pronouns.trim() ? (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>{profile.pronouns}</Text>
                    </View>
                  ) : null}
                </View>
              )}
              {profile.bio.trim() ? (
                <Text style={styles.bio}>{profile.bio}</Text>
              ) : (
                <Text style={styles.bioMuted}>
                  Toque em Editar para adicionar um recado
                </Text>
              )}
              {profile.link.trim() ? (
                <Pressable
                  onPress={() => void openExternalUrl(profile.link)}
                  style={styles.linkRow}
                >
                  <Ionicons name="link" size={16} color={theme.cyan} />
                  <Text style={[styles.linkText, { color: theme.cyan }]}>
                    {profile.link}
                  </Text>
                </Pressable>
              ) : null}
            </>
          )}
        </View>

        <View style={styles.mediaBar}>
          <Text style={styles.galleryTitle}>MÍDIA</Text>
          <Pressable onPress={onAddPhoto} style={styles.addPhotoBtn}>
            <Ionicons name="add" size={18} color="#fff" />
          </Pressable>
        </View>

        {profile.gallery.length === 0 ? (
          <Pressable onPress={onAddPhoto} style={styles.emptyGallery}>
            <Ionicons name="images-outline" size={32} color="#6a6a70" />
            <Text style={styles.emptyText}>Adicionar fotos e vídeos</Text>
          </Pressable>
        ) : (
          <View style={styles.gallery}>
            {profile.gallery.map((uri) => {
              const isVideo = guessMediaKind(uri) === 'video';
              return (
                <Pressable
                  key={uri}
                  onPress={() => openGalleryAt(uri)}
                  onLongPress={() => onRemovePhoto(uri)}
                  style={[styles.thumbWrap, { backgroundColor: theme.surface }]}
                >
                  {isVideo ? (
                    <View style={[styles.thumb, styles.videoThumb]}>
                      <Ionicons name="videocam" size={28} color="#fff" />
                    </View>
                  ) : (
                    <Image source={{ uri }} style={styles.thumb} />
                  )}
                  {isVideo ? (
                    <View style={styles.playBadge}>
                      <Ionicons name="play" size={12} color="#fff" />
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        )}
        {profile.gallery.length > 0 ? (
          <Text style={styles.hint}>
            Toque para abrir · segure para remover
          </Text>
        ) : null}
      </ScrollView>

      <MediaViewerModal
        visible={viewer != null}
        items={viewer?.items ?? []}
        initialIndex={viewer?.index ?? 0}
        onClose={() => setViewer(null)}
      />
      <CoverPickerModal
        visible={coverPickerOpen}
        gems={gems}
        ownedIds={ownedCoverIds}
        activeId={(profile.bannerCoverId as CoverId | null) ?? null}
        onClose={() => setCoverPickerOpen(false)}
        onSelect={(cover) => void onSelectCover(cover)}
        avatarUri={profile.avatarUri}
        displayName={profile.displayName}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  bannerWrap: {
    height: BANNER_H + 24,
  },
  banner: {
    width: '100%',
    height: BANNER_H,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerHint: {
    color: '#ffffff66',
    marginTop: 8,
    fontSize: 13,
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  topBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  currency: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0,0,0,0.35)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
  },
  currencyText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  avatarRow: {
    marginTop: -AVATAR / 2 - 8,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  avatarWrap: { position: 'relative' },
  avatarOuter: {
    width: AVATAR + 10,
    height: AVATAR + 10,
    borderRadius: (AVATAR + 10) / 2,
    borderWidth: 3,
    borderColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: ACCENT,
    shadowOpacity: 0.85,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
    elevation: 8,
  },
  avatarInner: {
    width: AVATAR,
    height: AVATAR,
    borderRadius: AVATAR / 2,
    borderWidth: 2,
    borderColor: 'rgba(92,225,255,0.45)',
    overflow: 'hidden',
  },
  avatarImg: { width: '100%', height: '100%' },
  avatarPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraBadge: {
    position: 'absolute',
    right: 4,
    bottom: 4,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(92,225,255,0.35)',
    marginBottom: 8,
  },
  editText: { color: ACCENT, fontWeight: '700', fontSize: 14 },
  info: { paddingHorizontal: 18, paddingTop: 14 },
  name: {
    color: '#fff',
    fontSize: 30,
    fontWeight: '300',
    letterSpacing: 0.3,
  },
  nameInput: {
    color: '#fff',
    fontSize: 26,
    fontWeight: '800',
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a30',
    paddingBottom: 6,
    marginBottom: 10,
  },
  phone: {
    color: '#8e8e93',
    fontSize: 15,
    marginTop: 6,
  },
  fieldInput: {
    color: '#e8e8ec',
    fontSize: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a30',
    paddingBottom: 6,
    marginBottom: 10,
  },
  editRow: { flexDirection: 'row', gap: 10 },
  halfField: { flex: 1 },
  symbolField: { width: 56, textAlign: 'center' },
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
  badgeSymbol: { color: '#c8c8cc', fontSize: 13 },
  badgeText: { color: '#e8e8ec', fontSize: 13, fontWeight: '500' },
  bio: {
    color: '#e8e8ec',
    fontSize: 15,
    lineHeight: 22,
    marginTop: 14,
  },
  bioMuted: {
    color: '#6a6a70',
    fontSize: 14,
    marginTop: 14,
  },
  bioInput: {
    color: '#e8e8ec',
    fontSize: 15,
    lineHeight: 22,
    minHeight: 64,
    textAlignVertical: 'top',
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a30',
    paddingBottom: 6,
    marginBottom: 10,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  linkText: {
    fontSize: 15,
    textDecorationLine: 'underline',
  },
  linkInput: {
    flex: 1,
    fontSize: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a30',
    paddingBottom: 4,
  },
  mediaBar: {
    marginTop: 22,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: '#2a2a32',
  },
  galleryTitle: {
    color: '#9a9aa0',
    fontSize: 13,
    fontWeight: '400',
    letterSpacing: 2,
  },
  addPhotoBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gallery: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  thumbWrap: {
    width: CELL,
    height: CELL,
    overflow: 'hidden',
  },
  thumb: { width: '100%', height: '100%' },
  videoThumb: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#222228',
  },
  playBadge: {
    position: 'absolute',
    right: 8,
    bottom: 8,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyGallery: {
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2a2a32',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 36,
    gap: 8,
  },
  emptyText: { color: '#6a6a70', fontSize: 14 },
  hint: {
    color: '#6a6a70',
    fontSize: 12,
    marginTop: 10,
    paddingHorizontal: 16,
  },
});
