import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ChatMessage } from '../api/client';
import { UserAvatar } from './UserAvatar';
import { colors } from '../theme/colors';

const notebook = require('../../assets/chat/ruby_notebook.png');

/**
 * Alvo: ~9 mensagens de linha única na área útil do chat.
 * row ≈ lineHeight(26) + padV(14*2) + marginV(5*2) ≈ 64px
 */
type Props = {
  message: ChatMessage;
  showAvatar: boolean;
  mcAvatarUri?: string | null;
};

function NpcAvatar() {
  return (
    <View style={styles.npcAvatar}>
      <Ionicons name="bicycle" size={18} color={colors.textMuted} />
    </View>
  );
}

export function MessageBubble({ message, showAvatar, mcAvatarUri }: Props) {
  const isMc = message.from === 'mc';

  return (
    <View style={[styles.row, isMc ? styles.rowMc : styles.rowNpc]}>
      {!isMc && (
        <View style={styles.avatarSlotLeft}>
          {showAvatar ? <NpcAvatar /> : <View style={styles.avatarSpacer} />}
        </View>
      )}
      <View style={[styles.bubble, isMc ? styles.bubbleMc : styles.bubbleNpc]}>
        {message.kind === 'image' ? (
          <View>
            <Image source={notebook} style={styles.image} resizeMode="cover" />
            {message.caption ? (
              <Text style={styles.caption}>{message.caption}</Text>
            ) : null}
          </View>
        ) : (
          <Text style={styles.text}>{message.text}</Text>
        )}
      </View>
      {isMc && (
        <View style={styles.avatarSlotRight}>
          {showAvatar ? (
            <UserAvatar
              uri={mcAvatarUri}
              size={36}
              borderColor={colors.accent}
            />
          ) : (
            <View style={styles.avatarSpacer} />
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    marginVertical: 5,
    paddingHorizontal: 12,
    alignItems: 'flex-end',
  },
  rowNpc: { justifyContent: 'flex-start' },
  rowMc: { justifyContent: 'flex-end' },
  avatarSlotLeft: { width: 42, marginRight: 8 },
  avatarSlotRight: { width: 42, marginLeft: 8 },
  npcAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#222',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarSpacer: { width: 36, height: 36 },
  bubble: {
    maxWidth: '74%',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  bubbleNpc: { backgroundColor: colors.bubbleNpc },
  bubbleMc: { backgroundColor: colors.bubbleMc },
  text: { color: colors.text, fontSize: 18, lineHeight: 26 },
  image: {
    width: 240,
    height: 176,
    borderRadius: 14,
    backgroundColor: '#111',
  },
  caption: {
    color: colors.textMuted,
    fontSize: 14,
    marginTop: 8,
    lineHeight: 20,
  },
});
