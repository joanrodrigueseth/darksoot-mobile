import React from 'react';
import {
  Image,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  avatarGradient,
  avatarSource,
  initialsFromName,
} from '../characters/assets';
import { Fonts } from '../theme/fonts';

type Props = {
  avatarKey: string;
  name?: string;
  size: number;
  style?: StyleProp<ViewStyle>;
};

export function CharacterAvatar({ avatarKey, name, size, style }: Props) {
  const source = avatarSource(avatarKey);
  const box = {
    width: size,
    height: size,
    borderRadius: size / 2,
  };

  if (source) {
    return (
      <View style={[box, styles.clip, style]}>
        <Image source={source} style={box} />
      </View>
    );
  }

  return (
    <LinearGradient
      colors={avatarGradient(avatarKey)}
      style={[box, styles.fallback, style]}
    >
      <Text style={[styles.initials, { fontSize: Math.round(size * 0.34) }]}>
        {initialsFromName(name ?? '')}
      </Text>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: '#fff',
    fontFamily: Fonts.semibold,
  },
});
