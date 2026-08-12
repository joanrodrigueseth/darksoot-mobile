import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Dimensions, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';

const { width, height } = Dimensions.get('window');

/** Cyber grid + particle chat wallpaper */
export function CyberChatBackground() {
  const drift = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.timing(drift, {
        toValue: 1,
        duration: 12000,
        useNativeDriver: true,
      }),
    ).start();
  }, [drift]);

  const particles = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        key: i,
        left: Math.random() * width,
        top: Math.random() * height * 0.7,
        size: 2 + Math.random() * 3,
        opacity: 0.2 + Math.random() * 0.5,
      })),
    [],
  );

  const translateY = drift.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 24],
  });

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={styles.sky} />
      {particles.map((p) => (
        <View
          key={p.key}
          style={[
            styles.particle,
            {
              left: p.left,
              top: p.top,
              width: p.size,
              height: p.size,
              opacity: p.opacity,
            },
          ]}
        />
      ))}
      <Animated.View style={[styles.gridWrap, { transform: [{ translateY }] }]}>
        {Array.from({ length: 14 }).map((_, row) => (
          <View key={`h-${row}`} style={[styles.hLine, { top: row * 18 }]} />
        ))}
        {Array.from({ length: 12 }).map((_, col) => (
          <View
            key={`v-${col}`}
            style={[
              styles.vLine,
              {
                left: `${(col / 11) * 100}%`,
                transform: [{ perspective: 400 }, { rotateX: '55deg' }],
              },
            ]}
          />
        ))}
      </Animated.View>
      <View style={styles.vignette} />
    </View>
  );
}

const styles = StyleSheet.create({
  sky: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.bgDeep,
  },
  particle: {
    position: 'absolute',
    borderRadius: 99,
    backgroundColor: colors.accent,
  },
  gridWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: -40,
    height: height * 0.42,
    opacity: 0.45,
  },
  hLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: colors.accent,
    opacity: 0.35,
  },
  vLine: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: colors.accent,
    opacity: 0.3,
  },
  vignette: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'transparent',
    borderWidth: 0,
  },
});
