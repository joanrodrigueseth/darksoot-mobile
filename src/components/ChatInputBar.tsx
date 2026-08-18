import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../theme/ThemeContext';
import { Fonts } from '../theme/fonts';
import { useI18n } from '../i18n/I18nContext';

type Props = {
  canReply?: boolean;
  composing?: boolean;
  onPressMessage?: () => void;
};

export function ChatInputBar({
  canReply = false,
  composing = false,
  onPressMessage,
}: Props) {
  const { colors, scheme } = useAppTheme();
  const { t } = useI18n();
  const pillBg = scheme === 'light' ? '#ffffff' : colors.surface;
  const sendBg = colors.accent;
  const placeholderColor =
    scheme === 'light' ? '#4a4a52' : '#d2d2d8';
  const placeholder = composing ? t('chat.choose') : t('chat.write');

  return (
    <View style={styles.wrap}>
      <Pressable
        disabled={!canReply}
        onPress={onPressMessage}
        style={[
          styles.pill,
          { backgroundColor: pillBg },
          !canReply && styles.dimmed,
        ]}
      >
        <Text
          style={[
            styles.placeholder,
            { color: placeholderColor },
          ]}
        >
          {placeholder}
        </Text>
        <View style={[styles.send, { backgroundColor: sendBg }]}>
          <Ionicons name="paper-plane" size={16} color="#fff" />
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 28,
    paddingLeft: 18,
    paddingRight: 6,
    paddingVertical: 6,
    minHeight: 52,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  placeholder: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 17,
    letterSpacing: 0.2,
  },
  send: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dimmed: { opacity: 0.72 },
});
