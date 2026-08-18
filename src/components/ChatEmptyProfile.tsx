import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CharacterAvatar } from './CharacterAvatar';
import { Fonts } from '../theme/fonts';
import { useAppTheme } from '../theme/ThemeContext';
import { useI18n } from '../i18n/I18nContext';
import { translateBio } from '../i18n/translate';

type Props = {
  avatarKey: string;
  name: string;
  displayName: string;
  bio?: string;
  onPress: () => void;
};

export function ChatEmptyProfile({
  avatarKey,
  name,
  displayName,
  bio,
  onPress,
}: Props) {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const bioText = translateBio(bio);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.wrap, pressed && styles.pressed]}
    >
      <CharacterAvatar avatarKey={avatarKey} name={displayName || name} size={108} />
      <Text style={[styles.displayName, { color: colors.text }]} numberOfLines={2}>
        {displayName || name}
      </Text>
      {displayName && displayName !== name ? (
        <Text style={[styles.name, { color: colors.textMuted }]} numberOfLines={1}>
          {name}
        </Text>
      ) : null}
      {bioText.trim() ? (
        <Text style={[styles.bio, { color: colors.text }]} numberOfLines={3}>
          {bioText}
        </Text>
      ) : null}
      <View style={[styles.cta, { borderColor: colors.border }]}>
        <Text style={[styles.ctaText, { color: colors.cyan }]}>
          {t('chat.viewProfile')}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    paddingTop: 36,
    paddingBottom: 28,
    paddingHorizontal: 28,
    gap: 8,
  },
  displayName: {
    fontFamily: Fonts.semibold,
    fontSize: 22,
    textAlign: 'center',
    marginTop: 10,
  },
  name: {
    fontFamily: Fonts.regular,
    fontSize: 15,
  },
  bio: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 21,
    marginTop: 4,
  },
  cta: {
    marginTop: 10,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 1,
  },
  ctaText: {
    fontFamily: Fonts.semibold,
    fontSize: 14,
  },
  pressed: { opacity: 0.75 },
});
