import React, { useCallback, useRef, useState } from 'react';
import { Alert, FlatList, StyleSheet, View } from 'react-native';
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
import { loadProfile } from '../profile/storage';
import { setActiveChatContact } from '../chat/messageNotify';
import { colors } from '../theme/colors';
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
  const listRef = useRef<FlatList>(null);

  const [name, setName] = useState('...');
  const [baseStatus, setBaseStatus] = useState('Ativo agora');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [visibleCount, setVisibleCount] = useState(0);
  const [pendingChoices, setPendingChoices] = useState<StoryChoice[] | null>(
    null,
  );
  const [typing, setTyping] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [unlockMinigame, setUnlockMinigame] = useState(false);
  const [mcAvatarUri, setMcAvatarUri] = useState<string | null>(null);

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
          const profile = await loadProfile();
          if (alive) setMcAvatarUri(profile.avatarUri);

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

          const serverIds = data.messages.map((m) => m.id);
          const unseen = data.messages.filter(
            (m) => !seenIdsRef.current.has(m.id),
          );

          // Já conversou antes: restaura histórico na hora, sem repetir o loop
          if (loadedOnceRef.current || data.messages.length > 1 || unseen.length === 0) {
            await markSeen(serverIds);
            setVisibleCount(data.messages.length);
            setPendingChoices(data.pendingChoices);
            setPlaying(false);
            loadedOnceRef.current = true;
            scrollEnd();
            return;
          }

          // Primeira mensagem da conversa (ex.: só "Oi Mc"): anima
          loadedOnceRef.current = true;
          setVisibleCount(0);
          await playSequence(data.messages, 0, data.pendingChoices);
        } catch (e) {
          if (alive) {
            Alert.alert(
              'Erro',
              e instanceof Error ? e.message : 'Falha ao carregar chat',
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
    }, [contactId, playSequence, markSeen]),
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
      Alert.alert('Erro', 'Opção inválida (sem id)');
      return;
    }
    if (choice.id === 'open_minigame') {
      navigation.navigate('MinigamePendrive');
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
      Alert.alert(
        'Erro',
        e instanceof Error ? e.message : 'Falha ao enviar escolha',
      );
      setPendingChoices([choice]);
    } finally {
      submittingRef.current = false;
      setBusy(false);
    }
  };

  const visible = messages.slice(0, visibleCount);
  const headerStatus = typing
    ? 'digitando...'
    : yourTurn
      ? 'aguardando sua resposta'
      : baseStatus;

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
    <View style={[styles.wrap, { paddingTop: insets.top }]}>
      <CyberChatBackground />
      <ChatHeader
        name={name}
        status={headerStatus}
        contactId={contactId}
        onBack={() => navigation.goBack()}
        onOpenProfile={() =>
          navigation.navigate('CharacterProfile', { contactId })
        }
        onCall={() => navigation.navigate('Call', { contactId })}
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
          const prev = visible[index - 1];
          const showAvatar = !prev || prev.from !== item.from;
          return <MessageBubble message={item} showAvatar={showAvatar} mcAvatarUri={mcAvatarUri} />;
        }}
        ListFooterComponent={typing ? <TypingIndicator /> : null}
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
  wrap: { flex: 1, backgroundColor: colors.bg },
  list: { paddingTop: 12, flexGrow: 1 },
  listWithInput: { paddingBottom: 28 },
  listWithPanel: { paddingBottom: 88 },
  listTyping: { paddingBottom: 120 },
});
