import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CharacterAvatar } from './CharacterAvatar';
import { Fonts } from '../theme/fonts';
import { useAppTheme } from '../theme/ThemeContext';

type Props = {
  name: string;
  status: string;
  contactId: string;
  online?: boolean;
  onBack: () => void;
  onOpenProfile: () => void;
};

export function ChatHeader({
  name,
  status,
  contactId,
  online = true,
  onBack,
  onOpenProfile,
}: Props) {
  const { colors, scheme } = useAppTheme();
  const barBg = colors.navBg;
  const backBg =
    scheme === 'light' ? colors.surfaceElevated : colors.surface;

  return (
    <View
      style={[
        styles.wrap,
        {
          backgroundColor: barBg,
          borderBottomColor: colors.border,
          paddingTop: 8,
        },
      ]}
    >
      <Pressable
        onPress={onBack}
        style={({ pressed }) => [
          styles.back,
          { backgroundColor: backBg },
          pressed && styles.pressed,
        ]}
        accessibilityLabel="Voltar"
      >
        <Ionicons name="chevron-back" size={22} color={colors.text} />
      </Pressable>

      <Pressable onPress={onOpenProfile} style={styles.identity}>
        <View style={styles.avatarWrap}>
          <CharacterAvatar avatarKey={contactId} name={name} size={52} />
          {online ? (
            <View style={[styles.onlineDot, { borderColor: barBg }]} />
          ) : null}
        </View>
        <View style={styles.meta}>
          <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
            {name}
          </Text>
          <Text
            style={[styles.status, { color: colors.textMuted }]}
            numberOfLines={1}
          >
            {status}
          </Text>
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  back: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.28,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  identity: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatarWrap: {
    width: 52,
    height: 52,
  },
  onlineDot: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: '#34c759',
    borderWidth: 2,
  },
  meta: { flex: 1 },
  name: {
    fontFamily: Fonts.semibold,
    fontSize: 18,
  },
  status: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    marginTop: 1,
  },
  pressed: { opacity: 0.75 },
});
