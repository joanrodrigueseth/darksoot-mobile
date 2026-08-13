import React, { useMemo } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { Contact } from '../api/client';
import { CharacterAvatar } from './CharacterAvatar';
import { useAppTheme } from '../theme/ThemeContext';
import { Fonts } from '../theme/fonts';

type Props = {
  visible: boolean;
  contacts: Contact[];
  onClose: () => void;
  onSelect: (contact: Contact) => void;
};

export function NewChatModal({ visible, contacts, onClose, onSelect }: Props) {
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();
  const sorted = useMemo(
    () =>
      [...contacts].sort((a, b) => {
        if (a.unlocked !== b.unlocked) return a.unlocked ? -1 : 1;
        return a.name.localeCompare(b.name, 'pt');
      }),
    [contacts],
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.wrap,
          { backgroundColor: colors.bg, paddingTop: insets.top },
        ]}
      >
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <Pressable onPress={onClose} hitSlop={12} style={styles.iconBtn}>
            <Ionicons name="close" size={26} color={colors.text} />
          </Pressable>
          <Text style={[styles.title, { color: colors.text }]}>
            Nova conversa
          </Text>
          <View style={styles.iconBtn} />
        </View>
        <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
          {sorted.map((c) => (
            <Pressable
              key={c.id}
              onPress={() => onSelect(c)}
              style={({ pressed }) => [
                styles.row,
                { borderBottomColor: colors.border },
                !c.unlocked && styles.locked,
                pressed && { backgroundColor: colors.surface },
              ]}
            >
              {c.unlocked ? (
                <CharacterAvatar
                  avatarKey={c.avatarKey}
                  name={c.name}
                  size={48}
                />
              ) : (
                <View
                  style={[styles.lockAvatar, { backgroundColor: colors.surface }]}
                >
                  <Ionicons
                    name="lock-closed"
                    size={20}
                    color={colors.textMuted}
                  />
                </View>
              )}
              <View style={styles.meta}>
                <Text style={[styles.name, { color: colors.text }]}>
                  {c.name}
                </Text>
                <Text style={[styles.sub, { color: colors.textMuted }]}>
                  {c.unlocked
                    ? c.status || 'Disponível'
                    : 'Disponível em capítulos futuros'}
                </Text>
              </View>
              {c.unlocked ? (
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={colors.textMuted}
                />
              ) : null}
            </Pressable>
          ))}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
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
    fontFamily: Fonts.semibold,
    fontSize: 17,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  locked: { opacity: 0.5 },
  lockAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  meta: { flex: 1 },
  name: { fontFamily: Fonts.semibold, fontSize: 16 },
  sub: { fontFamily: Fonts.regular, fontSize: 13, marginTop: 2 },
});
