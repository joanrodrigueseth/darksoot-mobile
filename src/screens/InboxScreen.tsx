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
import { CharacterAvatar } from '../components/CharacterAvatar';
import { NewChatModal } from '../components/NewChatModal';
import { playStore, stopStore } from '../audio/sounds';
import { BottomNav, type HomeTab } from '../components/BottomNav';
import { ProfilePanel } from '../components/ProfilePanel';
import { AppsPanel } from '../components/AppsPanel';
import { ThemesPanel } from '../components/ThemesPanel';
import { ensureMinigameAllowed } from '../game/minigameAccess';
import { notifyWarning } from '../notify/AppNotify';
import { loadProfile, type UserProfile } from '../profile/storage';
import { useAppTheme } from '../theme/ThemeContext';
import type { AppColors } from '../theme/colors';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Inbox'>;

export function InboxScreen({ navigation }: Props) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState<HomeTab>('messages');
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [newChatOpen, setNewChatOpen] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const [data, p] = await Promise.all([fetchContacts(), loadProfile()]);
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

  useEffect(() => {
    if (tab === 'shop') {
      void playStore();
      return () => {
        void stopStore();
      };
    }
    void stopStore();
  }, [tab]);

  const unreadTotal = useMemo(
    () => contacts.reduce((sum, c) => sum + c.unread, 0),
    [contacts],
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
                <Text style={styles.title}>Mensagens</Text>
                {profile?.displayName ? (
                  <Text style={styles.hello}>
                    Olá,{' '}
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
                  accessibilityLabel="Nova conversa"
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
                  accessibilityLabel="Configurações"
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
          <FlatList
            data={contacts}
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
                disabled={!item.unlocked}
                onPress={() =>
                  navigation.navigate('Chat', { contactId: item.id })
                }
                style={({ pressed }) => [
                  styles.row,
                  !item.unlocked && styles.locked,
                  pressed && item.unlocked && styles.pressed,
                ]}
              >
                {item.unlocked ? (
                  <CharacterAvatar
                    avatarKey={item.avatarKey}
                    name={item.name}
                    size={56}
                    style={styles.avatar}
                  />
                ) : (
                  <View style={styles.avatar}>
                    <Ionicons
                      name="lock-closed"
                      size={24}
                      color={colors.textMuted}
                    />
                  </View>
                )}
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
                    {item.unlocked
                      ? item.lastMessage
                      : 'Disponível em capítulos futuros'}
                  </Text>
                </View>
              </Pressable>
            )}
          />
          <NewChatModal
            visible={newChatOpen}
            contacts={contacts}
            onClose={() => setNewChatOpen(false)}
            onSelect={(c) => {
              if (!c.unlocked) {
                notifyWarning(
                  'Bloqueado',
                  'Este contato ainda não está disponível.',
                );
                return;
              }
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
      paddingBottom: 14,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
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
    title: { color: colors.text, fontSize: 32, fontWeight: '800' },
    hello: {
      color: colors.textMuted,
      marginTop: 6,
      fontSize: 18,
      fontWeight: '400',
      letterSpacing: 0.15,
      lineHeight: 24,
    },
    helloName: {
      color: colors.cyan,
      fontWeight: '600',
      letterSpacing: 0.2,
    },
    listPad: { paddingBottom: 24 },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingVertical: 16,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
    },
    locked: { opacity: 0.45 },
    pressed: { backgroundColor: colors.surfaceElevated },
    avatar: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 14,
    },
    meta: { flex: 1 },
    nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    name: { color: colors.text, fontSize: 18, fontWeight: '700' },
    preview: { color: colors.textMuted, marginTop: 5, fontSize: 15 },
    badge: {
      backgroundColor: colors.cyan,
      borderRadius: 10,
      minWidth: 20,
      paddingHorizontal: 6,
      alignItems: 'center',
    },
    badgeText: { color: '#0a0a0c', fontSize: 12, fontWeight: '700' },
  });
}
