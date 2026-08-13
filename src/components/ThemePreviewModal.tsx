import React from 'react';
import {
  ImageBackground,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { ChatTheme } from '../themes/catalog';
import { colors } from '../theme/colors';
import { Fonts } from '../theme/fonts';

const PREVIEW_LINES: { from: 'npc' | 'mc'; text: string }[] = [
  {
    from: 'npc',
    text: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit.',
  },
  {
    from: 'mc',
    text: 'Sed do eiusmod tempor incididunt ut labore et dolore magna.',
  },
  {
    from: 'npc',
    text: 'Ut enim ad minim veniam, quis nostrud exercitation.',
  },
  {
    from: 'mc',
    text: 'Duis aute irure dolor in reprehenderit in voluptate.',
  },
  {
    from: 'npc',
    text: 'Excepteur sint occaecat cupidatat non proident.',
  },
];

type Props = {
  visible: boolean;
  theme: ChatTheme | null;
  onClose: () => void;
  primaryLabel: string;
  onPrimary?: () => void;
  primaryDisabled?: boolean;
};

export function ThemePreviewModal({
  visible,
  theme,
  onClose,
  primaryLabel,
  onPrimary,
  primaryDisabled,
}: Props) {
  const insets = useSafeAreaInsets();
  if (!theme) return null;

  const body = (
    <View style={styles.chat}>
      {PREVIEW_LINES.map((line, i) => {
        const isMc = line.from === 'mc';
        const next = PREVIEW_LINES[i + 1];
        const isGroupEnd = !next || next.from !== line.from;
        return (
          <View
            key={`${theme.id}_${i}`}
            style={[styles.row, isMc ? styles.rowMc : styles.rowNpc]}
          >
            <View
              style={[
                styles.bubble,
                {
                  backgroundColor: isMc ? theme.mcBubble : theme.npcBubble,
                  borderBottomRightRadius: isMc && isGroupEnd ? 5 : 22,
                  borderBottomLeftRadius: !isMc && isGroupEnd ? 5 : 22,
                },
              ]}
            >
              <Text
                style={[
                  styles.bubbleText,
                  { color: isMc ? theme.mcText : theme.npcText },
                ]}
              >
                {line.text}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.wrap, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <Pressable onPress={onClose} hitSlop={12} style={styles.iconBtn}>
            <Ionicons name="close" size={26} color="#fff" />
          </Pressable>
          <Text style={styles.title} numberOfLines={1}>
            {theme.name}
          </Text>
          <View style={styles.iconBtn} />
        </View>

        <View style={styles.previewFrame}>
          {theme.wallpaper ? (
            <ImageBackground
              source={theme.wallpaper}
              style={styles.wallpaper}
              resizeMode="cover"
            >
              <View style={styles.dim}>{body}</View>
            </ImageBackground>
          ) : (
            <View style={[styles.wallpaper, styles.defaultBg]}>{body}</View>
          )}
        </View>

        <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
          {onPrimary ? (
            <Pressable
              onPress={onPrimary}
              disabled={primaryDisabled}
              style={({ pressed }) => [
                styles.primaryBtn,
                primaryDisabled && styles.primaryDisabled,
                pressed && !primaryDisabled && styles.pressed,
              ]}
            >
              <Text style={styles.primaryText}>{primaryLabel}</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#0c0e12' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingBottom: 10,
  },
  iconBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    textAlign: 'center',
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
  },
  previewFrame: {
    flex: 1,
    marginHorizontal: 12,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  wallpaper: { flex: 1 },
  defaultBg: { backgroundColor: '#000' },
  dim: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.18)',
    justifyContent: 'flex-end',
    paddingBottom: 20,
  },
  chat: { paddingTop: 24 },
  row: {
    flexDirection: 'row',
    marginVertical: 5,
    paddingHorizontal: 14,
  },
  rowNpc: { justifyContent: 'flex-start' },
  rowMc: { justifyContent: 'flex-end' },
  bubble: {
    maxWidth: '78%',
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  bubbleText: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: 0.15,
  },
  footer: { paddingHorizontal: 16, paddingTop: 14 },
  primaryBtn: {
    backgroundColor: '#5ce1ff',
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
  },
  primaryDisabled: { opacity: 0.4 },
  primaryText: {
    color: '#0a0a0c',
    fontWeight: '800',
    fontSize: 16,
  },
  pressed: { opacity: 0.85 },
});
