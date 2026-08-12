import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { colors } from '../theme/colors';

export function TypingIndicator() {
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
      <View style={styles.bubble}>
        {[0, 1, 2].map((i) => (
          <Animated.View
            key={i}
            style={[
              styles.dot,
              {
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
    paddingHorizontal: 54,
    marginTop: 8,
    marginBottom: 16,
  },
  bubble: {
    flexDirection: 'row',
    gap: 6,
    backgroundColor: colors.bubbleNpc,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.textMuted,
  },
});
