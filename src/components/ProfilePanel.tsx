import React, { useCallback, useRef, useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { playerPhone } from '../characters/assets';
import {
  DEFAULT_PROFILE,
  loadProfile,
  MAX_PROFILE_LINKS,
  saveProfile,
  sanitizeLinks,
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
import { Fonts } from '../theme/fonts';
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
import { ZodiacPicker } from './ZodiacPicker';
import { PronounPicker } from './PronounPicker';
import { DraggableGalleryGrid } from './DraggableGalleryGrid';
import { ProfileMediaTabs, type ProfileMediaTab } from './ProfileMediaTabs';
import { useI18n } from '../i18n/I18nContext';
import { t } from '../i18n';
import { setStoryPlayerName, translatePronouns, translateZodiac } from '../i18n/translate';

const ACCENT = '#5ce1ff';
const BANNER_H = 168;
const AVATAR = 128;
const COLS = 3;

async function pickMedia(
  opts: { square?: boolean; allowVideo?: boolean } = {},
): Promise<{ uri: string; kind: 'image' | 'video' } | null> {
  const { square = true, allowVideo = false } = opts;
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    notifyWarning(
      t('profile.permission'),
      t('profile.galleryAccess'),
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
  const { width: winW } = useWindowDimensions();
  const { colors: theme, scheme } = useAppTheme();
  const { t } = useI18n();
  const [gridW, setGridW] = useState(winW);
  const cell = Math.floor(gridW / COLS);
  const [profile, setProfile] = useState<UserProfile>(() => ({
    ...DEFAULT_PROFILE,
    phone: playerPhone(),
  }));
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [gems, setGems] = useState(0);
  const [ownedCoverIds, setOwnedCoverIds] = useState<CoverId[]>([]);
  const [coverPickerOpen, setCoverPickerOpen] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [mediaTab, setMediaTab] = useState<ProfileMediaTab>('grid');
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
        setStoryPlayerName(name);
      }
    } catch (e) {
      notifyError(t('error'), formatApiError(e, t('profile.saveFail')));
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
          t('shop.noGems'),
          t('profile.coverNeed', {
            price: cover.priceGems,
            gems: result.wallet.gems,
          }),
        );
        return;
      }
      applyWallet(result.wallet);
      if (!result.alreadyOwned) {
        notifySuccess(t('shop.bought'), t('shop.coverApplied'));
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
      notifyWarning(t('profile.limit'), t('profile.limitMedia'));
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
    Alert.alert(t('profile.removeMedia'), t('profile.removeMediaQ'), [
      { text: t('settings.cancel'), style: 'cancel' },
      {
        text: t('profile.remove'),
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
        scrollEnabled={!reordering}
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
              <Text style={styles.bannerHint}>{t('profile.changeCover')}</Text>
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
            <View style={styles.topBtn} />
          </View>
        </Pressable>

        {/* Avatar sobreposto */}
        <View style={styles.avatarRow}>
          <Pressable onPress={onAvatarPress} style={styles.avatarWrap}>
            <View
              style={[
                styles.avatarOuter,
                {
                  backgroundColor: theme.bg,
                  borderColor: scheme === 'light' ? '#ffffff' : '#000000',
                },
              ]}
            >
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
              accessibilityLabel={t('profile.changePhoto')}
            >
              <Ionicons name="camera" size={14} color="#fff" />
            </Pressable>
          </Pressable>

          <Pressable
            onPress={() => {
              if (editing) {
                const next = {
                  ...profile,
                  links: sanitizeLinks(profile.links),
                };
                void persist(next, { syncName: false });
                setEditing(false);
                return;
              }
              setEditing(true);
            }}
            style={styles.editBtn}
          >
            <Ionicons
              name={editing ? 'checkmark' : 'create-outline'}
              size={18}
              color={ACCENT}
            />
            <Text style={styles.editText}>
              {editing
                ? saving
                  ? t('profile.saving')
                  : t('profile.done')
                : t('profile.edit')}
            </Text>
          </Pressable>
        </View>

        <View style={styles.info}>
          {editing ? (
            <>
              <TextInput
                key={`name-${scheme}`}
                style={[
                  styles.nameInput,
                  {
                    color: theme.text,
                    fontFamily: Fonts.profileName,
                    borderBottomColor: theme.border,
                  },
                ]}
                value={profile.displayName}
                onChangeText={(displayName) =>
                  setProfile((p) => ({ ...p, displayName }))
                }
                onBlur={() => void persist(profile)}
                placeholder={t('setup.name')}
                placeholderTextColor={theme.textMuted}
                selectionColor={theme.cyan}
                cursorColor={theme.text}
                keyboardAppearance={scheme}
                underlineColorAndroid="transparent"
                maxLength={32}
              />
              <TextInput
                key={`phone-${scheme}`}
                style={[
                  styles.fieldInput,
                  { color: theme.text, borderBottomColor: theme.border },
                ]}
                value={profile.phone}
                onChangeText={(phone) => setProfile((p) => ({ ...p, phone }))}
                onBlur={() => void persist(profile, { syncName: false })}
                placeholder={t('profile.phone')}
                placeholderTextColor={theme.textMuted}
                selectionColor={theme.cyan}
                cursorColor={theme.text}
                keyboardAppearance={scheme}
                underlineColorAndroid="transparent"
                keyboardType="phone-pad"
                maxLength={24}
              />
              <ZodiacPicker
                zodiac={profile.zodiac}
                zodiacSymbol={profile.zodiacSymbol}
                onChange={({ zodiac, zodiacSymbol }) => {
                  const next = { ...profile, zodiac, zodiacSymbol };
                  void persist(next, { syncName: false });
                }}
              />
              <PronounPicker
                value={profile.pronouns}
                onChange={(pronouns) => {
                  const next = { ...profile, pronouns };
                  void persist(next, { syncName: false });
                }}
              />
              <TextInput
                key={`bio-${scheme}`}
                style={[
                  styles.bioInput,
                  { color: theme.text, borderBottomColor: theme.border },
                ]}
                value={profile.bio}
                onChangeText={(bio) => setProfile((p) => ({ ...p, bio }))}
                onBlur={() => void persist(profile, { syncName: false })}
                placeholder={t('profile.recadoPlaceholder')}
                placeholderTextColor={theme.textMuted}
                selectionColor={theme.cyan}
                cursorColor={theme.text}
                keyboardAppearance={scheme}
                underlineColorAndroid="transparent"
                multiline
                maxLength={140}
              />
            </>
          ) : (
            <>
              <Text style={[styles.name, { color: theme.text }]}>
                {profile.displayName || 'Mc'}
              </Text>
              {profile.phone.trim() ? (
                <Text style={[styles.phone, { color: theme.textMuted }]}>
                  {playerPhone(profile.phone)}
                </Text>
              ) : null}
              {(profile.zodiac.trim() || profile.pronouns.trim()) && (
                <View style={styles.badges}>
                  {profile.zodiac.trim() ? (
                    <View
                      style={[
                        styles.badge,
                        { backgroundColor: theme.surfaceElevated },
                      ]}
                    >
                      {profile.zodiacSymbol.trim() ? (
                        <Text
                          style={[styles.badgeSymbol, { color: theme.textMuted }]}
                        >
                          {profile.zodiacSymbol}
                        </Text>
                      ) : null}
                      <Text style={[styles.badgeText, { color: theme.text }]}>
                        {translateZodiac(profile.zodiac)}
                      </Text>
                    </View>
                  ) : null}
                  {profile.pronouns.trim() ? (
                    <View
                      style={[
                        styles.badge,
                        { backgroundColor: theme.surfaceElevated },
                      ]}
                    >
                      <Text style={[styles.badgeText, { color: theme.text }]}>
                        {translatePronouns(profile.pronouns)}
                      </Text>
                    </View>
                  ) : null}
                </View>
              )}
              {profile.bio.trim() ? (
                <Text style={[styles.bio, { color: theme.text }]}>
                  {profile.bio}
                </Text>
              ) : (
                <Text style={[styles.bioMuted, { color: theme.textMuted }]}>
                  {t('profile.addRecado')}
                </Text>
              )}
            </>
          )}
        </View>

        <ProfileMediaTabs
          tab={mediaTab}
          onChange={setMediaTab}
          rightSlot={
            mediaTab === 'grid' ? (
              <Pressable
                onPress={() => void onAddPhoto()}
                style={styles.addPhotoBtn}
                accessibilityLabel={t('profile.addMedia')}
              >
                <Ionicons name="add" size={18} color="#fff" />
              </Pressable>
            ) : null
          }
        />

        {mediaTab === 'link' ? (
          <View style={styles.linkTab}>
            {editing ? (
              <>
                {profile.links.map((link, i) => (
                  <View key={`link-edit-${i}`} style={styles.linkCardRow}>
                    <Ionicons name="link" size={18} color={theme.cyan} />
                    <TextInput
                      key={`link-${scheme}-${i}`}
                      style={[
                        styles.linkInput,
                        { color: theme.text, borderBottomColor: theme.border },
                      ]}
                      value={link}
                      onChangeText={(value) =>
                        setProfile((p) => {
                          const links = [...p.links];
                          links[i] = value;
                          return { ...p, links };
                        })
                      }
                      onBlur={() => void persist(profile, { syncName: false })}
                      placeholder={t('profile.linkPlaceholder')}
                      placeholderTextColor={theme.textMuted}
                      selectionColor={theme.cyan}
                      cursorColor={theme.text}
                      keyboardAppearance={scheme}
                      underlineColorAndroid="transparent"
                      autoCapitalize="none"
                      autoCorrect={false}
                      keyboardType="url"
                      maxLength={80}
                    />
                    <Pressable
                      onPress={() => {
                        const links = profile.links.filter((_, idx) => idx !== i);
                        void persist({ ...profile, links }, { syncName: false });
                      }}
                      hitSlop={8}
                      accessibilityLabel={t('profile.removeLink')}
                    >
                      <Ionicons name="close" size={16} color={theme.textMuted} />
                    </Pressable>
                  </View>
                ))}
                {profile.links.length < MAX_PROFILE_LINKS ? (
                  <Pressable
                    onPress={() =>
                      setProfile((p) => ({
                        ...p,
                        links:
                          p.links.length >= MAX_PROFILE_LINKS
                            ? p.links
                            : [...p.links, ''],
                      }))
                    }
                    style={styles.addLinkBtn}
                  >
                    <Ionicons name="add" size={16} color={theme.cyan} />
                    <Text style={[styles.addLinkText, { color: theme.cyan }]}>
                      {t('profile.addLink')}
                    </Text>
                  </Pressable>
                ) : null}
              </>
            ) : sanitizeLinks(profile.links).length > 0 ? (
              sanitizeLinks(profile.links).map((link, i) => (
                <Pressable
                  key={`link-${i}-${link}`}
                  onPress={() => void openExternalUrl(link)}
                  style={[styles.linkCard, { backgroundColor: theme.surface }]}
                >
                  <Ionicons name="link" size={18} color={theme.cyan} />
                  <Text style={[styles.linkCardText, { color: theme.cyan }]}>
                    {link}
                  </Text>
                </Pressable>
              ))
            ) : (
              <Text style={[styles.emptyText, styles.emptyTab, { color: theme.textMuted }]}>
                {t('profile.noLink')}
              </Text>
            )}
          </View>
        ) : profile.gallery.length === 0 ? (
          <Pressable
            onPress={() => void onAddPhoto()}
            style={[styles.emptyGallery, { borderColor: theme.border }]}
          >
            <Ionicons name="images-outline" size={32} color={theme.textMuted} />
            <Text style={[styles.emptyText, { color: theme.textMuted }]}>
              {t('profile.addMedia')}
            </Text>
          </Pressable>
        ) : (
          <View
            style={styles.gallery}
            onLayout={(e) => {
              const w = e.nativeEvent.layout.width;
              if (w > 0 && w !== gridW) setGridW(w);
            }}
          >
            <DraggableGalleryGrid
              uris={profile.gallery}
              cell={cell}
              surfaceColor={theme.surface}
              onDraggingChange={setReordering}
              onReorder={(gallery) => {
                void persist({ ...profile, gallery }, { syncName: false });
              }}
              onOpen={openGalleryAt}
              onRemove={editing ? onRemovePhoto : undefined}
            />
          </View>
        )}
        {mediaTab === 'grid' && profile.gallery.length > 0 ? (
          <Text style={[styles.hint, { color: theme.textMuted }]}>{t('profile.mediaHint')}</Text>
        ) : null}
        <Text style={[styles.privacyNote, { color: theme.textMuted }]}>
          {t('profile.privacy')}
        </Text>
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
  avatarRow: {
    marginTop: -AVATAR / 2 - 8,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  avatarWrap: { position: 'relative' },
  avatarOuter: {
    width: AVATAR + 8,
    height: AVATAR + 8,
    borderRadius: (AVATAR + 8) / 2,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInner: {
    width: AVATAR,
    height: AVATAR,
    borderRadius: AVATAR / 2,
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
    fontFamily: Fonts.profileName,
    fontSize: 28,
    letterSpacing: -0.3,
  },
  nameInput: {
    fontFamily: Fonts.profileName,
    fontSize: 26,
    letterSpacing: -0.3,
    borderBottomWidth: 1,
    paddingBottom: 6,
    marginBottom: 10,
  },
  phone: {
    fontSize: 15,
    marginTop: 6,
  },
  fieldInput: {
    fontSize: 15,
    borderBottomWidth: 1,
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
    fontSize: 15,
    lineHeight: 22,
    marginTop: 14,
  },
  bioMuted: {
    fontSize: 14,
    marginTop: 14,
  },
  bioInput: {
    fontSize: 15,
    lineHeight: 22,
    minHeight: 64,
    textAlignVertical: 'top',
    borderBottomWidth: 1,
    paddingBottom: 6,
    marginBottom: 10,
  },
  linkInput: {
    flex: 1,
    fontSize: 15,
    borderBottomWidth: 1,
    paddingBottom: 4,
  },
  addLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
    alignSelf: 'flex-start',
  },
  addLinkText: { fontSize: 14, fontWeight: '600' },
  addPhotoBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gallery: {
    width: '100%',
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
  emptyText: { fontSize: 14 },
  emptyTab: {
    textAlign: 'center',
    marginTop: 36,
  },
  linkTab: { padding: 16, gap: 10 },
  linkCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 12,
  },
  linkCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  linkCardText: { fontSize: 15, flex: 1 },
  hint: {
    fontSize: 12,
    marginTop: 10,
    paddingHorizontal: 16,
  },
  privacyNote: {
    fontSize: 12,
    lineHeight: 17,
    marginTop: 12,
    marginBottom: 8,
    paddingHorizontal: 16,
  },
});
