import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { fetchContacts, resetStory, type Contact } from '../api/client';
import { playStore, stopStore } from '../audio/sounds';
import { BottomNav, type HomeTab } from '../components/BottomNav';
import { ProfilePanel } from '../components/ProfilePanel';
import { loadProfile, type UserProfile } from '../profile/storage';
import { colors } from '../theme/colors';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Inbox'>;

const ACCENT = '#5ce1ff';

export function InboxScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState<HomeTab>('messages');
  const [profile, setProfile] = useState<UserProfile | null>(null);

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
      navigation.navigate('MinigamePendrive');
      return;
    }
    setTab(next);
  };

  const onReset = () => {
    Alert.alert(
      'Reiniciar história',
      'Apaga todo o progresso da história e recomeça do início. Seu perfil é mantido.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Reiniciar',
          style: 'destructive',
          onPress: async () => {
            try {
              await resetStory();
              setTab('messages');
              await load();
            } catch (e) {
              Alert.alert(
                'Erro',
                e instanceof Error ? e.message : 'Falha ao reiniciar',
              );
            }
          },
        },
      ],
    );
  };

  return (
    <View style={styles.wrap}>
      {tab === 'profile' ? (
        <ProfilePanel />
      ) : tab === 'messages' ? (
        <>
          <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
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
              <Pressable
                onPress={() => navigation.navigate('Settings')}
                hitSlop={10}
                style={({ pressed }) => [
                  styles.settingsBtn,
                  pressed && styles.settingsPressed,
                ]}
                accessibilityLabel="Configurações"
              >
                <Ionicons name="settings-outline" size={24} color="#c8c8cc" />
              </Pressable>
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
                tintColor={ACCENT}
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
                <View style={styles.avatar}>
                  <Ionicons
                    name={item.unlocked ? 'person' : 'lock-closed'}
                    size={24}
                    color={colors.textMuted}
                  />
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
                    {item.unlocked
                      ? item.lastMessage
                      : 'Disponível em capítulos futuros'}
                  </Text>
                </View>
              </Pressable>
            )}
          />
        </>
      ) : (
        <PlaceholderTab
          tab={tab}
          top={insets.top}
          onReset={tab === 'apps' ? onReset : undefined}
        />
      )}

      <BottomNav
        active={tab}
        onChange={onTabChange}
        badges={{ messages: unreadTotal }}
      />
    </View>
  );
}

function PlaceholderTab({
  tab,
  top,
  onReset,
}: {
  tab: HomeTab;
  top: number;
  onReset?: () => void;
}) {
  const copy =
    tab === 'apps'
      ? {
          title: 'Apps',
          icon: 'grid-outline' as const,
          text: 'Apps e utilitários chegam em capítulos futuros.',
        }
      : {
          title: 'Loja',
          icon: 'storefront-outline' as const,
          text: 'A loja ainda está fechada. Volte mais tarde.',
        };

  return (
    <View style={[styles.placeholder, { paddingTop: top + 24 }]}>
      <Ionicons name={copy.icon} size={48} color="#6a6a70" />
      <Text style={styles.placeholderTitle}>{copy.title}</Text>
      <Text style={styles.placeholderText}>{copy.text}</Text>
      {onReset ? (
        <Pressable onPress={onReset} style={styles.resetBtn}>
          <Text style={styles.resetText}>Reiniciar progresso</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#14161a' },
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
  settingsBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1c1c1e',
    marginTop: 2,
  },
  settingsPressed: { opacity: 0.7 },
  title: { color: colors.text, fontSize: 32, fontWeight: '800' },
  hello: {
    color: '#8b8b93',
    marginTop: 6,
    fontSize: 18,
    fontWeight: '400',
    letterSpacing: 0.15,
    lineHeight: 24,
  },
  helloName: {
    color: ACCENT,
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
  pressed: { backgroundColor: '#111' },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#1c1c1e',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  meta: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { color: colors.text, fontSize: 18, fontWeight: '700' },
  preview: { color: colors.textMuted, marginTop: 5, fontSize: 15 },
  badge: {
    backgroundColor: ACCENT,
    borderRadius: 10,
    minWidth: 20,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  badgeText: { color: '#0a0a0c', fontSize: 12, fontWeight: '700' },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 10,
  },
  placeholderTitle: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '800',
    marginTop: 8,
  },
  placeholderText: {
    color: '#8e8e93',
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
  },
  resetBtn: {
    marginTop: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.pink,
  },
  resetText: { color: colors.pink, fontWeight: '700' },
});
