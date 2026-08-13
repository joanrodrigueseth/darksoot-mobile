import React, { useCallback, useRef, useState } from 'react';
import { FlatList, ImageBackground, StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as SecureStore from 'expo-secure-store';
import {
  fetchChat,
  sendChoice,
  type ChatMessage,
  type StoryChoice,
} from '../api/client';
import { ChatHeader } from '../components/ChatHeader';
import { ChatInputBar } from '../components/ChatInputBar';
import { ReplyPanel } from '../components/ReplyPanel';
import { CyberChatBackground } from '../components/CyberChatBackground';
import { MessageBubble } from '../components/MessageBubble';
import { TypingIndicator } from '../components/TypingIndicator';
import { setActiveChatContact } from '../chat/messageNotify';
import { notifyError } from '../notify/AppNotify';
import { formatApiError } from '../api/errors';
import { ensureMinigameAllowed } from '../game/minigameAccess';
import { getChatTheme, type ChatTheme } from '../themes/catalog';
import { loadWallet } from '../themes/storage';
import { useAppTheme } from '../theme/ThemeContext';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Chat'>;

function seenKey(contactId: string) {
  return `darksoot_seen_${contactId}`;
}

async function loadSeenIds(contactId: string): Promise<Set<string>> {
  try {
    const raw = await SecureStore.getItemAsync(seenKey(contactId));
    if (!raw) return new Set();
    const arr = JSON.parse(raw) as string[];
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

async function saveSeenIds(contactId: string, ids: Set<string>) {
  try {
    await SecureStore.setItemAsync(
      seenKey(contactId),
      JSON.stringify([...ids]),
    );
  } catch {
    // ignore
  }
}

export function typingDelayMs(msg: ChatMessage): number {
  if (msg.delayMs != null) return clamp(msg.delayMs, 400, 4500);
  if (msg.kind === 'image') return 1400;
  const len = (msg.text ?? '').length;
  return clamp(650 + len * 38, 800, 4200);
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function wait(ms: number, signal?: { cancelled: boolean }) {
  return new Promise<void>((resolve) => {
    const t = setTimeout(resolve, ms);
    if (!signal) return;
    const iv = setInterval(() => {
      if (signal.cancelled) {
        clearTimeout(t);
        clearInterval(iv);
        resolve();
      }
    }, 40);
    setTimeout(() => clearInterval(iv), ms + 20);
  });
}

export function ChatScreen({ navigation, route }: Props) {
  const { contactId } = route.params;
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();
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


  const cancelRef = useRef({ cancelled: false });
  const seenIdsRef = useRef<Set<string>>(new Set());
  const playbackGen = useRef(0);
  const submittingRef = useRef(false);
  const loadedOnceRef = useRef(false);

  const scrollEnd = () => {
    requestAnimationFrame(() =>
      listRef.current?.scrollToEnd({ animated: true }),
    );
  };

  const markSeen = useCallback(
    async (ids: string[]) => {
      for (const id of ids) seenIdsRef.current.add(id);
      await saveSeenIds(contactId, seenIdsRef.current);
    },
    [contactId],
  );

  const playSequence = useCallback(
    async (
      all: ChatMessage[],
      startFrom: number,
      choicesAfter: StoryChoice[] | null,
    ) => {
      const gen = ++playbackGen.current;
      setPlaying(true);
      setPendingChoices(null);
      setTyping(false);

      for (let i = startFrom; i < all.length; i++) {
        if (cancelRef.current.cancelled || gen !== playbackGen.current) return;
        const msg = all[i];
        if (seenIdsRef.current.has(msg.id)) {
          setVisibleCount(i + 1);
          continue;
        }

        if (msg.from === 'npc') {
          setTyping(true);
          scrollEnd();
          await wait(typingDelayMs(msg), cancelRef.current);
          if (cancelRef.current.cancelled || gen !== playbackGen.current) return;
          setTyping(false);
          seenIdsRef.current.add(msg.id);
          setVisibleCount(i + 1);
          scrollEnd();
          await wait(260, cancelRef.current);
        } else {
          seenIdsRef.current.add(msg.id);
          setVisibleCount(i + 1);
          scrollEnd();
          await wait(220, cancelRef.current);
        }
      }

      if (cancelRef.current.cancelled || gen !== playbackGen.current) return;
      await saveSeenIds(contactId, seenIdsRef.current);
      setTyping(false);
      setPlaying(false);
      setPendingChoices(choicesAfter);
      scrollEnd();
    },
    [contactId],
  );

  useFocusEffect(
    useCallback(() => {
      cancelRef.current = { cancelled: false };
      setActiveChatContact(contactId);
      let alive = true;

      (async () => {
        try {
          const wallet = await loadWallet();
          if (alive) {
            setChatTheme(getChatTheme(wallet.activeThemeId));
          }

          seenIdsRef.current = await loadSeenIds(contactId);
          const data = await fetchChat(contactId);
          if (!alive || cancelRef.current.cancelled) return;

          setName(data.contact.name);
          setBaseStatus(data.contact.status);
          setMessages(data.messages);
          setUnlockMinigame(
            Boolean(
              data.flags.unlock_pendrive_match3 &&
                !data.flags.pendrive_decrypted,
            ),
          );

          // Mensagens já recebidas (visíveis na home) entram na hora, sem digitar
          const serverIds = data.messages.map((m) => m.id);
          await markSeen(serverIds);
          setVisibleCount(data.messages.length);
          setPendingChoices(data.pendingChoices);
          setTyping(false);
          setPlaying(false);
          loadedOnceRef.current = true;
          scrollEnd();
        } catch (e) {
          if (alive) {
            notifyError(
              'Erro',
              formatApiError(e, 'Falha ao carregar chat'),
            );
          }
        }
      })();

      return () => {
        alive = false;
        cancelRef.current.cancelled = true;
        playbackGen.current += 1;
        setActiveChatContact(null);
      };
    }, [contactId, markSeen]),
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
      notifyError('Erro', 'Opção inválida (sem id)');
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

      for (let i = 0; i < prevLen && i < data.messages.length; i++) {
        seenIdsRef.current.add(data.messages[i].id);
      }
      await saveSeenIds(contactId, seenIdsRef.current);

      setVisibleCount(prevLen);
      const pendingDecrypt = Boolean(
        data.flags.unlock_pendrive_match3 && !data.flags.pendrive_decrypted,
      );
      if (pendingDecrypt) setUnlockMinigame(true);

      await playSequence(data.messages, prevLen, data.pendingChoices);

      // Abre o minigame assim que o arquivo é “enviado”
      if (pendingDecrypt) {
        navigation.navigate('MinigamePendrive');
      }
    } catch (e) {
      notifyError(
        'Erro',
        formatApiError(e, 'Falha ao enviar escolha'),
      );
      setPendingChoices([choice]);
    } finally {
      submittingRef.current = false;
      setBusy(false);
    }
  };

  const visible = messages.slice(0, visibleCount);
  const headerStatus = typing ? 'digitando...' : baseStatus;

  const panelChoices: StoryChoice[] = yourTurn
    ? pendingChoices!
    : showMinigame
      ? [
          {
            id: 'open_minigame',
            label: 'Abrir ruby_pendrive.enc',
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
        name={name}
        status={headerStatus}
        contactId={contactId}
        online={!typing}
        onBack={() => navigation.goBack()}
        onOpenProfile={() =>
          navigation.navigate('CharacterProfile', { contactId })
        }
      />
      <FlatList
        ref={listRef}
        data={visible}
        keyExtractor={(m) => m.id}
        contentContainerStyle={[
          styles.list,
          showReplyPanel ? styles.listWithPanel : styles.listWithInput,
          typing && styles.listTyping,
        ]}
        onContentSizeChange={scrollEnd}
        renderItem={({ item, index }) => {
          const next = visible[index + 1];
          const isGroupEnd = !next || next.from !== item.from;
          return (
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
            />
          );
        }}
        ListFooterComponent={
          typing ? (
            <TypingIndicator contactId={contactId} contactName={name} />
          ) : null
        }
      />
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
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  wallpaperDim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.22)',
  },
  list: { paddingTop: 12, flexGrow: 1 },
  listWithInput: { paddingBottom: 28 },
  listWithPanel: { paddingBottom: 88 },
  listTyping: { paddingBottom: 120 },
});
