import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, ImageBackground, StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  fetchChat,
  fetchContactProfile,
  sendChoice,
  type CharacterProfile,
  type ChatMessage,
  type StoryChoice,
} from '../api/client';
import { ChatHeader } from '../components/ChatHeader';
import { ChatEmptyProfile } from '../components/ChatEmptyProfile';
import { ChatInputBar } from '../components/ChatInputBar';
import { ReplyPanel } from '../components/ReplyPanel';
import { CyberChatBackground } from '../components/CyberChatBackground';
import { MessageBubble } from '../components/MessageBubble';
import { TypingIndicator } from '../components/TypingIndicator';
import { UnreadCatchupBanner } from '../components/UnreadCatchupBanner';
import {
  MediaViewerModal,
  type MediaItem,
} from '../components/MediaViewerModal';
import { mediaEntry, mediaSource } from '../characters/assets';
import {
  clearUnread,
  ensureDelivery,
  getDelivery,
  getUnread,
  lastConsecutiveSeenIndex,
  loadSeenIds,
  loadUnread,
  saveSeenIds,
  subscribeDelivery,
  whenDeliveryIdle,
  type DeliverySnapshot,
} from '../chat/delivery';
import { getCachedChat, loadChatCache, saveChatCache } from '../chat/cache';
import { setActiveChatContact } from '../chat/messageNotify';
import { notifyError } from '../notify/AppNotify';
import { formatApiError } from '../api/errors';
import { ensureMinigameAllowed } from '../game/minigameAccess';
import { getChatTheme, type ChatTheme } from '../themes/catalog';
import { loadWallet, refundGems } from '../themes/storage';
import { useAppTheme } from '../theme/ThemeContext';
import { useI18n } from '../i18n/I18nContext';
import { translateStatus } from '../i18n/translate';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Chat'>;

function findUnreadStartId(
  messages: ChatMessage[],
  deliveredCount: number,
  unreadNpc: number,
): string | null {
  if (unreadNpc <= 0 || deliveredCount <= 0) return null;
  let left = unreadNpc;
  for (let i = Math.min(deliveredCount, messages.length) - 1; i >= 0; i--) {
    if (messages[i].from === 'npc') {
      left -= 1;
      if (left === 0) return messages[i].id;
    }
  }
  return null;
}

export function ChatScreen({ navigation, route }: Props) {
  const { contactId } = route.params;
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const listRef = useRef<FlatList>(null);

  const [name, setName] = useState('...');
  const [baseStatus, setBaseStatus] = useState('Online agora');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [visibleCount, setVisibleCount] = useState(0);
  const [pendingChoices, setPendingChoices] = useState<StoryChoice[] | null>(
    null,
  );
  const [typing, setTyping] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [unlockMinigame, setUnlockMinigame] = useState(false);
  const [chatTheme, setChatTheme] = useState<ChatTheme>(() => getChatTheme('default'));
  const [unreadNotice, setUnreadNotice] = useState(0);
  const [unreadStartId, setUnreadStartId] = useState<string | null>(null);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [profile, setProfile] = useState<CharacterProfile | null>(null);
  const [chatReady, setChatReady] = useState(false);

  const leftChatRef = useRef(false);
  const submittingRef = useRef(false);
  const followEndRef = useRef(true);
  const scrolledToUnreadRef = useRef<string | null>(null);

  const scrollEnd = () => {
    if (!followEndRef.current) return;
    requestAnimationFrame(() =>
      listRef.current?.scrollToEnd({ animated: true }),
    );
  };

  const applySnap = useCallback((snap: DeliverySnapshot | null) => {
    if (!snap) return;
    setVisibleCount(Math.max(0, snap.deliveredCount));
    setTyping(snap.typing);
    setPlaying(snap.running);
    setPendingChoices(snap.running ? null : snap.pendingChoices);
    scrollEnd();
  }, []);

  useEffect(() => {
    return subscribeDelivery(() => applySnap(getDelivery(contactId)));
  }, [contactId, applySnap]);

  const applyLocal = useCallback(
    (opts: {
      name: string;
      status?: string;
      messages: ChatMessage[];
      lastIdx: number;
      pending: StoryChoice[] | null;
      flags?: Record<string, boolean>;
    }) => {
      setName(opts.name);
      if (opts.status) setBaseStatus(opts.status);
      setMessages(opts.messages);
      if (opts.flags) {
        setUnlockMinigame(
          Boolean(
            opts.flags.unlock_pendrive_match3 &&
              !opts.flags.pendrive_decrypted,
          ),
        );
      }
      ensureDelivery({
        contactId,
        name: opts.name,
        messages: opts.messages,
        lastDeliveredIndex: opts.lastIdx,
        pendingChoices: opts.pending,
      });
      applySnap(getDelivery(contactId));
    },
    [contactId, applySnap],
  );

  useFocusEffect(
    useCallback(() => {
      leftChatRef.current = false;
      setActiveChatContact(contactId);
      setChatReady(false);
      setProfile(null);
      let alive = true;

      const cachedUnread = getUnread(contactId);
      setUnreadNotice(cachedUnread);
      setUnreadStartId(null);
      followEndRef.current = cachedUnread <= 0;
      scrolledToUnreadRef.current = null;

      void (async () => {
        const n = await loadUnread(contactId);
        if (!alive) return;
        setUnreadNotice(n);
        if (n !== cachedUnread) setUnreadStartId(null);
        followEndRef.current = n <= 0;
        await clearUnread(contactId);
      })();

      const live = getDelivery(contactId);
      const mem = getCachedChat(contactId);
      if (live) {
        applyLocal({
          name: live.name,
          messages: live.messages,
          lastIdx: live.deliveredCount - 1,
          pending: live.pendingChoices,
        });
      } else if (mem) {
        applyLocal({
          name: mem.name,
          status: mem.status || undefined,
          messages: mem.messages,
          lastIdx: mem.deliveredIndex,
          pending: mem.pendingChoices,
          flags: mem.flags,
        });
      }

      (async () => {
        try {
          const wallet = await loadWallet();
          if (alive) {
            setChatTheme(getChatTheme(wallet.activeThemeId));
          }

          const cached = mem ?? (await loadChatCache(contactId));
          if (!alive) return;
          if (!live && cached && !mem) {
            applyLocal({
              name: cached.name,
              status: cached.status || undefined,
              messages: cached.messages,
              lastIdx: cached.deliveredIndex,
              pending: cached.pendingChoices,
              flags: cached.flags,
            });
          }

          const [seen, data] = await Promise.all([
            loadSeenIds(contactId),
            fetchChat(contactId),
            fetchContactProfile(contactId)
              .then((p) => {
                if (alive) setProfile(p.profile);
              })
              .catch(() => undefined),
          ]);
          if (!alive) return;

          const liveNow = getDelivery(contactId);
          const lastIdx = Math.max(
            liveNow ? liveNow.deliveredCount - 1 : -1,
            cached?.deliveredIndex ?? -1,
            lastConsecutiveSeenIndex(data.messages, seen),
          );

          applyLocal({
            name: data.contact.name,
            status: data.contact.status,
            messages: data.messages,
            lastIdx,
            pending: data.pendingChoices,
            flags: data.flags,
          });

          await saveChatCache({
            contactId,
            name: data.contact.name,
            status: data.contact.status,
            messages: data.messages,
            pendingChoices: data.pendingChoices,
            flags: data.flags,
            deliveredIndex: lastIdx,
          });
        } catch (e) {
          if (alive && !getDelivery(contactId) && !getCachedChat(contactId)) {
            notifyError(
              t('error'),
              formatApiError(e, t('chat.loadFail')),
            );
          }
        } finally {
          if (alive) setChatReady(true);
        }
      })();

      return () => {
        alive = false;
        leftChatRef.current = true;
        setActiveChatContact(null);
      };
    }, [contactId, applySnap, applyLocal]),
  );

  const yourTurn =
    !playing &&
    !typing &&
    !busy &&
    pendingChoices != null &&
    pendingChoices.length > 0 &&
    visibleCount >= messages.length;

  const showMinigame =
    unlockMinigame &&
    !yourTurn &&
    !playing &&
    !typing &&
    !busy &&
    visibleCount >= messages.length;

  const showReplyPanel = yourTurn || showMinigame;

  const onSelect = async (choice: StoryChoice) => {
    if (submittingRef.current || busy || playing || typing) return;
    if (!choice?.id) {
      notifyError(t('error'), t('chat.invalidOption'));
      return;
    }
    if (choice.id === 'open_minigame') {
      void (async () => {
        const ok = await ensureMinigameAllowed();
        if (ok) navigation.navigate('MinigamePendrive');
      })();
      return;
    }
    submittingRef.current = true;
    setBusy(true);
    setPendingChoices(null);

    try {
      const prevLen = messages.length;
      const data = await sendChoice(contactId, choice.id);
      setMessages(data.messages);

      const seen = await loadSeenIds(contactId);
      for (let i = 0; i < prevLen && i < data.messages.length; i++) {
        seen.add(data.messages[i].id);
      }
      await saveSeenIds(contactId, seen);

      await saveChatCache({
        contactId,
        name,
        status: baseStatus,
        messages: data.messages,
        pendingChoices: data.pendingChoices,
        flags: data.flags,
        deliveredIndex: prevLen - 1,
      });

      const pendingDecrypt = Boolean(
        data.flags.unlock_pendrive_match3 && !data.flags.pendrive_decrypted,
      );
      if (pendingDecrypt) setUnlockMinigame(true);

      ensureDelivery({
        contactId,
        name,
        messages: data.messages,
        lastDeliveredIndex: prevLen - 1,
        pendingChoices: data.pendingChoices,
      });
      applySnap(getDelivery(contactId));
      await whenDeliveryIdle(contactId);

      if (leftChatRef.current) return;
      if (pendingDecrypt) {
        navigation.navigate('MinigamePendrive');
      }
    } catch (e) {
      if (choice.premium || (choice.priceGems ?? 0) > 0) {
        await refundGems(
          choice.priceGems && choice.priceGems > 0 ? choice.priceGems : 15,
        );
      }
      notifyError(
        t('error'),
        formatApiError(e, t('chat.sendFail')),
      );
      setPendingChoices([choice]);
    } finally {
      submittingRef.current = false;
      setBusy(false);
    }
  };

  const visible = messages.slice(0, visibleCount);
  const headerStatus = typing ? t('chat.typing') : translateStatus(baseStatus);
  const chatMedia: MediaItem[] = visible.flatMap((m) => {
    if (m.kind !== 'image') return [];
    const key = m.assetKey || 'ruby_notebook';
    const entry = mediaEntry(key);
    const source = entry?.source ?? mediaSource(key) ?? mediaSource('ruby_notebook');
    if (!source) return [];
    return [
      {
        id: m.id,
        kind: entry?.kind ?? 'image',
        source,
      } satisfies MediaItem,
    ];
  });

  useEffect(() => {
    if (unreadNotice <= 0) {
      setUnreadStartId(null);
      followEndRef.current = true;
      return;
    }
    if (unreadStartId) return;
    const id = findUnreadStartId(messages, visibleCount, unreadNotice);
    if (id) setUnreadStartId(id);
  }, [unreadNotice, unreadStartId, messages, visibleCount]);

  useEffect(() => {
    if (!unreadStartId || unreadNotice <= 0) {
      if (unreadNotice <= 0) scrolledToUnreadRef.current = null;
      return;
    }
    if (scrolledToUnreadRef.current === unreadStartId) return;
    const idx = messages
      .slice(0, visibleCount)
      .findIndex((m) => m.id === unreadStartId);
    if (idx < 0) return;
    scrolledToUnreadRef.current = unreadStartId;
    followEndRef.current = false;
    const t = setTimeout(() => {
      listRef.current?.scrollToIndex({
        index: idx,
        animated: true,
        viewPosition: 0.08,
      });
    }, 60);
    return () => clearTimeout(t);
  }, [unreadStartId, unreadNotice, visibleCount, messages]);

  const panelChoices: StoryChoice[] = yourTurn
    ? pendingChoices!
    : showMinigame
      ? [
          {
            id: 'open_minigame',
            label: t('chat.openPendrive'),
            next: 'minigame',
          },
        ]
      : [];

  return (
    <View style={[styles.wrap, { backgroundColor: colors.bg }]}>
      {chatTheme.wallpaper ? (
        <ImageBackground
          source={chatTheme.wallpaper}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
        >
          <View style={styles.wallpaperDim} />
        </ImageBackground>
      ) : (
        <CyberChatBackground />
      )}
      <ChatHeader
        name={profile?.name || name}
        status={headerStatus}
        contactId={profile?.avatarKey || contactId}
        online={!typing}
        onBack={() => navigation.goBack()}
        onOpenProfile={() =>
          navigation.navigate('CharacterProfile', { contactId })
        }
      />
      <View style={styles.listWrap}>
        <FlatList
          ref={listRef}
          data={visible}
          keyExtractor={(m) => m.id}
          ListHeaderComponent={
            chatReady && visible.length === 0 && profile ? (
              <ChatEmptyProfile
                avatarKey={profile.avatarKey}
                name={profile.name}
                displayName={profile.displayName}
                bio={profile.bio}
                onPress={() =>
                  navigation.navigate('CharacterProfile', { contactId })
                }
              />
            ) : null
          }
          contentContainerStyle={[
            styles.list,
            showReplyPanel ? styles.listWithPanel : styles.listWithInput,
            typing && styles.listTyping,
          ]}
          onContentSizeChange={scrollEnd}
          onScrollToIndexFailed={(info) => {
            setTimeout(() => {
              listRef.current?.scrollToIndex({
                index: info.index,
                animated: true,
                viewPosition: 0.08,
              });
            }, 120);
          }}
          renderItem={({ item, index }) => {
            const next = visible[index + 1];
            const isGroupEnd = !next || next.from !== item.from;
            return (
              <View>
                {unreadNotice > 0 && item.id === unreadStartId ? (
                  <UnreadCatchupBanner
                    count={unreadNotice}
                    onDismiss={() => {
                      setUnreadNotice(0);
                      setUnreadStartId(null);
                      followEndRef.current = true;
                    }}
                  />
                ) : null}
                <MessageBubble
                  message={item}
                  showAvatar={isGroupEnd}
                  isGroupEnd={isGroupEnd}
                  contactId={contactId}
                  contactName={name}
                  npcBubble={chatTheme.npcBubble}
                  mcBubble={chatTheme.mcBubble}
                  npcText={chatTheme.npcText}
                  mcText={chatTheme.mcText}
                  onOpenImage={
                    item.kind === 'image'
                      ? () => {
                          const idx = chatMedia.findIndex((m) => m.id === item.id);
                          if (idx >= 0) setViewerIndex(idx);
                        }
                      : undefined
                  }
                />
              </View>
            );
          }}
          ListFooterComponent={
            typing ? (
              <TypingIndicator contactId={contactId} contactName={name} />
            ) : null
          }
        />
      </View>
      {showReplyPanel ? (
        <View style={{ paddingBottom: Math.max(insets.bottom, 0) }}>
          <ReplyPanel
            choices={panelChoices}
            onSelect={onSelect}
            disabled={busy || playing}
          />
        </View>
      ) : (
        <View style={{ paddingBottom: Math.max(insets.bottom, 8) }}>
          <ChatInputBar canReply={false} />
        </View>
      )}
      <MediaViewerModal
        visible={viewerIndex != null}
        items={chatMedia}
        initialIndex={viewerIndex ?? 0}
        onClose={() => setViewerIndex(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  listWrap: { flex: 1 },
  wallpaperDim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.22)',
  },
  list: { paddingTop: 12, flexGrow: 1 },
  listWithInput: { paddingBottom: 28 },
  listWithPanel: { paddingBottom: 88 },
  listTyping: { paddingBottom: 120 },
});
