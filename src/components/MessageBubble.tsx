import React from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import type { ChatMessage } from '../api/client';
import { CharacterAvatar } from './CharacterAvatar';
import { LinkedText } from './LinkedText';
import { mediaSource } from '../characters/assets';
import { useAppTheme } from '../theme/ThemeContext';
import { Fonts } from '../theme/fonts';
import { useI18n } from '../i18n/I18nContext';
import { translateStory } from '../i18n/translate';

const notebook = require('../../assets/chat/ruby_notebook.png');

const BUBBLE_R = 22;
const TAIL_R = 5;
const AVATAR = 40;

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
  onOpenImage?: () => void;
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
  onOpenImage,
}: Props) {
  const { colors } = useAppTheme();
  const { t } = useI18n();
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
            <Pressable
              onPress={onOpenImage}
              disabled={!onOpenImage}
              accessibilityRole="imagebutton"
              accessibilityLabel={
                message.caption
                  ? translateStory(message.caption)
                  : t('chat.photo')
              }
            >
              <Image
                source={
                  mediaSource(message.assetKey || 'ruby_notebook') ?? notebook
                }
                style={styles.image}
                resizeMode="cover"
              />
            </Pressable>
            {message.caption ? (
              <LinkedText
                text={translateStory(message.caption)}
                style={[styles.caption, { color: textColor }]}
              />
            ) : null}
          </View>
        ) : (
          <LinkedText
            text={translateStory(message.text)}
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
    paddingHorizontal: 18,
    paddingVertical: 13,
  },
  text: {
    fontFamily: Fonts.regular,
    fontSize: 17,
    lineHeight: 25,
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
    fontSize: 15,
    marginTop: 8,
    lineHeight: 21,
    opacity: 0.85,
  },
});
