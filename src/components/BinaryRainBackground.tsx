import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Dimensions, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';

const { width, height } = Dimensions.get('window');
const COLS = 18;
const ROWS = 28;

export function BinaryRainBackground() {
  const offset = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.timing(offset, {
        toValue: 1,
        duration: 8000,
        useNativeDriver: true,
      }),
    ).start();
  }, [offset]);

  const grid = useMemo(
    () =>
      Array.from({ length: ROWS }, (_, r) =>
        Array.from({ length: COLS }, (_, c) => ((r + c) % 3 === 0 ? '1' : '0')),
      ),
    [],
  );

  const translateY = offset.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 28],
  });

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={styles.bg} />
      <Animated.View style={[styles.layer, { transform: [{ translateY }] }]}>
        {grid.map((row, r) => (
          <View key={r} style={styles.row}>
            {row.map((bit, c) => (
              <Text
                key={`${r}-${c}`}
                style={[
                  styles.bit,
                  {
                    opacity: 0.08 + ((r + c) % 5) * 0.04,
                    color: (r + c) % 2 === 0 ? colors.cyan : colors.purple,
                  },
                ]}
              >
                {bit}
              </Text>
            ))}
          </View>
        ))}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  bg: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#050510',
  },
  layer: {
    position: 'absolute',
    top: -40,
    left: 0,
    width,
    height: height + 80,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    height: (height + 80) / ROWS,
  },
  bit: {
    fontFamily: 'monospace',
    fontSize: 11,
    width: width / COLS,
    textAlign: 'center',
  },
});
