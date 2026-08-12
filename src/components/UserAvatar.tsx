import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';

type Props = {
  uri?: string | null;
  size?: number;
  borderColor?: string;
  icon?: keyof typeof Ionicons.glyphMap;
};

export function UserAvatar({
  uri,
  size = 40,
  borderColor,
  icon = 'person',
}: Props) {
  const radius = size / 2;
  return (
    <View
      style={[
        styles.wrap,
        {
          width: size,
          height: size,
          borderRadius: radius,
          borderColor: borderColor ?? 'transparent',
          borderWidth: borderColor ? 2 : 0,
        },
      ]}
    >
      {uri ? (
        <Image
          source={{ uri }}
          style={{ width: size, height: size, borderRadius: radius }}
        />
      ) : (
        <Ionicons name={icon} size={Math.round(size * 0.45)} color={colors.textMuted} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: '#1c1c1e',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
