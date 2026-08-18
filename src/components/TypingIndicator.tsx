import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { CharacterAvatar } from './CharacterAvatar';
import { useAppTheme } from '../theme/ThemeContext';

const BUBBLE_R = 22;
const AVATAR = 40;

type Props = {
  contactId: string;
  contactName: string;
};

export function TypingIndicator({ contactId, contactName }: Props) {
  const { colors } = useAppTheme();
  const a = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(a, { toValue: 1, duration: 500, useNativeDriver: true }),
        Animated.timing(a, { toValue: 0, duration: 500, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [a]);

  return (
    <View style={styles.row}>
      <CharacterAvatar
        avatarKey={contactId}
        name={contactName}
        size={AVATAR}
      />
      <View
        style={[
          styles.bubble,
          { backgroundColor: colors.bubbleNpc },
        ]}
      >
        {[0, 1, 2].map((i) => (
          <Animated.View
            key={i}
            style={[
              styles.dot,
              {
                backgroundColor: colors.textMuted,
                opacity: a.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.3 + i * 0.1, 1 - i * 0.15],
                }),
              },
            ]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    marginTop: 4,
    marginBottom: 16,
    alignItems: 'flex-end',
    gap: 8,
  },
  bubble: {
    flexDirection: 'row',
    gap: 6,
    borderRadius: BUBBLE_R,
    borderBottomLeftRadius: 5,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
