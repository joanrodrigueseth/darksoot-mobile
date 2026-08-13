import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import type { ChatMessage } from '../api/client';
import { CharacterAvatar } from './CharacterAvatar';
import { LinkedText } from './LinkedText';
import { useAppTheme } from '../theme/ThemeContext';
import { Fonts } from '../theme/fonts';

const notebook = require('../../assets/chat/ruby_notebook.png');

const BUBBLE_R = 22;
const TAIL_R = 5;
const AVATAR = 32;

type Props = {
  message: ChatMessage;
  showAvatar: boolean;
  isGroupEnd?: boolean;
  contactId: string;
  contactName: string;
  npcBubble?: string;
  mcBubble?: string;
  npcText?: string;
  mcText?: string;
};

export function MessageBubble({
  message,
  showAvatar,
  isGroupEnd = true,
  contactId,
  contactName,
  npcBubble,
  mcBubble,
  npcText,
  mcText,
}: Props) {
  const { colors } = useAppTheme();
  const isMc = message.from === 'mc';
  const bubbleBg = isMc
    ? (mcBubble ?? colors.bubbleMc)
    : (npcBubble ?? colors.bubbleNpc);
  const textColor = isMc
    ? (mcText ?? colors.text)
    : (npcText ?? colors.text);

  return (
    <View style={[styles.row, isMc ? styles.rowMc : styles.rowNpc]}>
      {!isMc ? (
        <NpcFace
          visible={showAvatar}
          contactId={contactId}
          contactName={contactName}
        />
      ) : null}
      <View
        style={[
          styles.bubble,
          { backgroundColor: bubbleBg },
          isMc
            ? {
                borderBottomRightRadius: isGroupEnd ? TAIL_R : BUBBLE_R,
              }
            : {
                borderBottomLeftRadius: isGroupEnd ? TAIL_R : BUBBLE_R,
              },
        ]}
      >
        {message.kind === 'image' ? (
          <View>
            <Image source={notebook} style={styles.image} resizeMode="cover" />
            {message.caption ? (
              <LinkedText
                text={message.caption}
                style={[styles.caption, { color: textColor }]}
              />
            ) : null}
          </View>
        ) : (
          <LinkedText
            text={message.text ?? ''}
            style={[styles.text, { color: textColor }]}
          />
        )}
      </View>
    </View>
  );
}

function NpcFace({
  visible,
  contactId,
  contactName,
}: {
  visible: boolean;
  contactId: string;
  contactName: string;
}) {
  if (!visible) {
    return <View style={styles.avatarSlot} />;
  }
  return (
    <CharacterAvatar
      avatarKey={contactId}
      name={contactName}
      size={AVATAR}
    />
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    marginVertical: 6,
    paddingHorizontal: 12,
    alignItems: 'flex-end',
    gap: 8,
  },
  rowNpc: { justifyContent: 'flex-start' },
  rowMc: { justifyContent: 'flex-end' },
  avatarSlot: {
    width: AVATAR,
    height: AVATAR,
  },
  bubble: {
    maxWidth: '78%',
    borderRadius: BUBBLE_R,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  text: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: 0.15,
  },
  image: {
    width: 220,
    height: 160,
    borderRadius: 14,
    backgroundColor: '#111',
  },
  caption: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    marginTop: 8,
    lineHeight: 18,
    opacity: 0.85,
  },
});
