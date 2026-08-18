import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { fetchContacts, type Contact } from '../api/client';
import {
  getDelivery,
  getUnread,
  hydrateUnreads,
  subscribeDelivery,
} from '../chat/delivery';
import { CharacterAvatar } from '../components/CharacterAvatar';
import { NewChatModal } from '../components/NewChatModal';
import { playStore, stopStore } from '../audio/sounds';
import { BottomNav, type HomeTab } from '../components/BottomNav';
import { ProfilePanel } from '../components/ProfilePanel';
import { AppsPanel } from '../components/AppsPanel';
import { ThemesPanel } from '../components/ThemesPanel';
import { ensureMinigameAllowed } from '../game/minigameAccess';
import { loadProfile, type UserProfile } from '../profile/storage';
import { useAppTheme } from '../theme/ThemeContext';
import { useI18n } from '../i18n/I18nContext';
import { translatePreview, isContactOnline } from '../i18n/translate';
import type { AppColors } from '../theme/colors';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Inbox'>;

function overlayContact(c: Contact): Contact {
  const d = getDelivery(c.id);
  const localUnread = getUnread(c.id);
  return {
    ...c,
    lastMessage: d?.typing
      ? 'digitando...'
      : d?.lastPreview || c.lastMessage,
    unread: Math.max(c.unread, localUnread),
    status: d?.typing ? 'digitando...' : c.status,
  };
}

export function InboxScreen({ navigation }: Props) {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState<HomeTab>('messages');
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [deliveryTick, setDeliveryTick] = useState(0);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const [data, p] = await Promise.all([fetchContacts(), loadProfile()]);
      await hydrateUnreads(data.contacts.map((c) => c.id));
      setContacts(data.contacts);
      setProfile(p);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
      return () => {
        void stopStore();
      };
    }, [load]),
  );

  useEffect(() => subscribeDelivery(() => setDeliveryTick((n) => n + 1)), []);

  useEffect(() => {
    if (tab === 'shop') {
      void playStore();
      return () => {
        void stopStore();
      };
    }
    void stopStore();
  }, [tab]);

  const visibleContacts = useMemo(
    () => contacts.filter((c) => c.unlocked).map(overlayContact),
    [contacts, deliveryTick],
  );

  const unreadTotal = useMemo(
    () => visibleContacts.reduce((sum, c) => sum + c.unread, 0),
    [visibleContacts],
  );

  const onTabChange = (next: HomeTab) => {
    if (next === 'minigame') {
      void (async () => {
        const ok = await ensureMinigameAllowed();
        if (ok) navigation.navigate('MinigamePendrive');
      })();
      return;
    }
    setTab(next);
  };

  return (
    <View style={styles.wrap}>
      {tab === 'profile' ? (
        <ProfilePanel />
      ) : tab === 'shop' ? (
        <ThemesPanel mode="shop" topInset={0} />
      ) : tab === 'apps' ? (
        <AppsPanel topInset={0} />
      ) : tab === 'messages' ? (
        <>
          <View style={[styles.header, { paddingTop: 14 }]}>
            <View style={styles.headerTop}>
              <View style={styles.headerText}>
                <Text style={styles.title}>{t('inbox.title')}</Text>
                {profile?.displayName ? (
                  <Text style={styles.hello}>
                    {t('inbox.hello')}{' '}
                    <Text style={styles.helloName}>{profile.displayName}</Text>
                  </Text>
                ) : null}
              </View>
              <View style={styles.headerActions}>
                <Pressable
                  onPress={() => setNewChatOpen(true)}
                  hitSlop={10}
                  style={({ pressed }) => [
                    styles.settingsBtn,
                    pressed && styles.settingsPressed,
                  ]}
                  accessibilityLabel={t('inbox.newChat')}
                >
                  <Ionicons
                    name="create-outline"
                    size={24}
                    color={colors.textMuted}
                  />
                </Pressable>
                <Pressable
                  onPress={() => navigation.navigate('Settings')}
                  hitSlop={10}
                  style={({ pressed }) => [
                    styles.settingsBtn,
                    pressed && styles.settingsPressed,
                  ]}
                  accessibilityLabel={t('inbox.settings')}
                >
                  <Ionicons
                    name="settings-outline"
                    size={24}
                    color={colors.textMuted}
                  />
                </Pressable>
              </View>
            </View>
          </View>
          <View style={styles.listCard}>
            <FlatList
              data={visibleContacts}
              keyExtractor={(c) => c.id}
              contentContainerStyle={styles.listPad}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={load}
                  tintColor={colors.cyan}
                />
              }
              renderItem={({ item }) => (
                <Pressable
                  onPress={() =>
                    navigation.navigate('Chat', { contactId: item.id })
                  }
                  style={({ pressed }) => [
                    styles.row,
                    pressed && styles.pressed,
                  ]}
                >
                  <View style={styles.avatarWrap}>
                    <CharacterAvatar
                      avatarKey={item.avatarKey}
                      name={item.name}
                      size={72}
                      style={styles.avatar}
                    />
                    {isContactOnline(item.status) ? (
                      <View
                        style={[
                          styles.onlineDot,
                          { borderColor: colors.surface },
                        ]}
                      />
                    ) : null}
                  </View>
                  <View style={styles.meta}>
                    <View style={styles.nameRow}>
                      <Text style={styles.name}>{item.name}</Text>
                      {item.unread > 0 ? (
                        <View style={styles.badge}>
                          <Text style={styles.badgeText}>{item.unread}</Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={styles.preview} numberOfLines={1}>
                      {item.status === 'digitando...'
                        ? t('chat.typing')
                        : translatePreview(
                            item.lastMessage,
                            profile?.displayName,
                          )}
                    </Text>
                  </View>
                </Pressable>
              )}
            />
          </View>
          <NewChatModal
            visible={newChatOpen}
            contacts={visibleContacts}
            onClose={() => setNewChatOpen(false)}
            onSelect={(c) => {
              setNewChatOpen(false);
              navigation.navigate('Chat', { contactId: c.id });
            }}
          />
        </>
      ) : null}

      <BottomNav
        active={tab}
        onChange={onTabChange}
        badges={{ messages: unreadTotal }}
      />
    </View>
  );
}

function createStyles(colors: AppColors) {
  return StyleSheet.create({
    wrap: { flex: 1, backgroundColor: colors.bg },
    header: {
      paddingHorizontal: 20,
      paddingBottom: 16,
    },
    headerTop: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: 12,
    },
    headerText: { flex: 1 },
    headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    settingsBtn: {
      width: 42,
      height: 42,
      borderRadius: 21,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surface,
      marginTop: 2,
    },
    settingsPressed: { opacity: 0.7 },
    title: { color: colors.text, fontSize: 36, fontWeight: '800' },
    hello: {
      color: colors.textMuted,
      marginTop: 6,
      fontSize: 20,
      fontWeight: '400',
      letterSpacing: 0.15,
      lineHeight: 26,
    },
    helloName: {
      color: colors.cyan,
      fontWeight: '600',
      letterSpacing: 0.2,
    },
    listCard: {
      flex: 1,
      marginHorizontal: 12,
      marginBottom: 8,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      overflow: 'hidden',
    },
    listPad: { paddingBottom: 12, flexGrow: 1 },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingVertical: 18,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
    },
    pressed: { backgroundColor: colors.surfaceElevated },
    avatarWrap: {
      width: 72,
      height: 72,
      marginRight: 16,
    },
    avatar: {
      width: 72,
      height: 72,
      borderRadius: 36,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    onlineDot: {
      position: 'absolute',
      right: 2,
      bottom: 2,
      width: 16,
      height: 16,
      borderRadius: 8,
      backgroundColor: '#34c759',
      borderWidth: 3,
    },
    meta: { flex: 1 },
    nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    name: { color: colors.text, fontSize: 21, fontWeight: '700' },
    preview: { color: colors.textMuted, marginTop: 6, fontSize: 17 },
    badge: {
      backgroundColor: colors.cyan,
      borderRadius: 11,
      minWidth: 22,
      paddingHorizontal: 7,
      alignItems: 'center',
    },
    badgeText: { color: '#0a0a0c', fontSize: 13, fontWeight: '700' },
  });
}
