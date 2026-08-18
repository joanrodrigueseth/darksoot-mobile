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
import { useI18n } from '../i18n/I18nContext';
import { translateStatus, isContactOnline } from '../i18n/translate';
import { localeTag } from '../i18n';

type Props = {
  visible: boolean;
  contacts: Contact[];
  onClose: () => void;
  onSelect: (contact: Contact) => void;
};

export function NewChatModal({ visible, contacts, onClose, onSelect }: Props) {
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();
  const { t, lang } = useI18n();
  const sorted = useMemo(
    () =>
      [...contacts]
        .filter((c) => c.unlocked)
        .sort((a, b) => a.name.localeCompare(b.name, localeTag(lang))),
    [contacts, lang],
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
            {t('inbox.newChat')}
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
                pressed && { backgroundColor: colors.surface },
              ]}
            >
              <View style={styles.avatarWrap}>
                <CharacterAvatar
                  avatarKey={c.avatarKey}
                  name={c.name}
                  size={64}
                />
                {isContactOnline(c.status) ? (
                  <View
                    style={[
                      styles.onlineDot,
                      { borderColor: colors.bg },
                    ]}
                  />
                ) : null}
              </View>
              <View style={styles.meta}>
                <Text style={[styles.name, { color: colors.text }]}>
                  {c.name}
                </Text>
                <Text style={[styles.sub, { color: colors.textMuted }]}>
                  {translateStatus(c.status) || t('chat.available')}
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={colors.textMuted}
              />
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
    paddingVertical: 14,
    gap: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  meta: { flex: 1 },
  avatarWrap: {
    width: 64,
    height: 64,
  },
  onlineDot: {
    position: 'absolute',
    right: 1,
    bottom: 1,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#34c759',
    borderWidth: 2.5,
  },
  name: { fontFamily: Fonts.semibold, fontSize: 19 },
  sub: { fontFamily: Fonts.regular, fontSize: 15, marginTop: 3 },
});
