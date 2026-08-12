import React, { useEffect, useRef } from 'react';
import { Animated, Image, StyleSheet, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';

const logo = require('../../assets/bluegems-studios.png');
const STUDIO_MS = 2400;

type Props = NativeStackScreenProps<RootStackParamList, 'Boot'>;

/** Splash 1: logo do estúdio → Title */
export function BootScreen({ navigation }: Props) {
  const opacity = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0.92)).current;
  const aliveRef = useRef(true);

  useEffect(() => {
    aliveRef.current = true;
    Animated.timing(opacity, {
      toValue: 1,
      duration: 700,
      useNativeDriver: true,
    }).start();

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1100,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.92,
          duration: 1100,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();

    const t = setTimeout(() => {
      if (!aliveRef.current) return;
      Animated.timing(opacity, {
        toValue: 0,
        duration: 450,
        useNativeDriver: true,
      }).start(() => {
        if (aliveRef.current) navigation.replace('Title');
      });
    }, STUDIO_MS);

    return () => {
      aliveRef.current = false;
      loop.stop();
      clearTimeout(t);
    };
  }, [navigation, opacity, pulse]);

  return (
    <View style={styles.wrap}>
      <Animated.View style={{ opacity, transform: [{ scale: pulse }] }}>
        <Image source={logo} style={styles.logo} resizeMode="contain" />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    backgroundColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  logo: {
    width: 300,
    height: 300,
    maxWidth: '100%',
  },
});
