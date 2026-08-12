import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';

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
  return (
    <View style={styles.wrap}>
      <View style={[styles.camera, !canReply && styles.dimmed]}>
        <Ionicons name="camera" size={20} color="#fff" />
      </View>
      <Pressable
        disabled={!canReply}
        onPress={onPressMessage}
        style={[
          styles.input,
          canReply && styles.inputReady,
          composing && styles.inputComposing,
          !canReply && styles.dimmed,
        ]}
      >
        <Text
          style={[
            styles.placeholder,
            canReply && styles.placeholderReady,
          ]}
        >
          {composing
            ? 'Escolha uma resposta…'
            : canReply
              ? 'Toque para responder…'
              : 'Mensagem...'}
        </Text>
        <View style={styles.icons}>
          <Ionicons name="mic-outline" size={20} color={colors.textMuted} />
          <Ionicons name="image-outline" size={20} color={colors.textMuted} />
          <Ionicons name="happy-outline" size={20} color={colors.textMuted} />
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 8,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  camera: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.inputBg,
    borderRadius: 22,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  inputReady: {
    borderColor: colors.accent,
  },
  inputComposing: {
    borderColor: colors.purple,
    backgroundColor: '#252530',
  },
  dimmed: { opacity: 0.55 },
  placeholder: { flex: 1, color: colors.textMuted, fontSize: 15 },
  placeholderReady: { color: colors.text },
  icons: { flexDirection: 'row', gap: 12 },
});
