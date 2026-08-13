import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { API_URL, ensureGuestAuth } from '../api/client';
import { playTheme, stopTheme } from '../audio/sounds';
import { needsPlayerSetup } from '../profile/storage';
import { colors } from '../theme/colors';
import type { RootStackParamList } from '../navigation/types';

const MIN_TITLE_MS = 1800;
const ACCENT = '#5ce1ff';

type Props = NativeStackScreenProps<RootStackParamList, 'Title'>;

/**
 * Splash 2: nome do jogo + loading.
 * Após carregar: botão texto JOGAR + música theme em loop.
 */
export function TitleScreen({ navigation }: Props) {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const fade = useRef(new Animated.Value(0)).current;
  const titlePulse = useRef(new Animated.Value(0.96)).current;
  const playOpacity = useRef(new Animated.Value(0)).current;
  const aliveRef = useRef(true);

  useEffect(() => {
    aliveRef.current = true;
    Animated.timing(fade, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(titlePulse, {
          toValue: 1,
          duration: 1400,
          useNativeDriver: true,
        }),
        Animated.timing(titlePulse, {
          toValue: 0.96,
          duration: 1400,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();

    return () => {
      aliveRef.current = false;
      loop.stop();
      void stopTheme();
    };
  }, [fade, titlePulse]);

  const boot = useCallback(async () => {
    setError(null);
    setReady(false);
    const started = Date.now();
    try {
      await ensureGuestAuth();
      const wait = Math.max(0, MIN_TITLE_MS - (Date.now() - started));
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      if (!aliveRef.current) return;
      setReady(true);
      await playTheme();
      Animated.timing(playOpacity, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }).start();
    } catch (e) {
      if (!aliveRef.current) return;
      const msg = e instanceof Error ? e.message : 'Falha ao conectar';
      setError(`${msg}\n\nAPI: ${API_URL}\nRode: docker compose up -d`);
    }
  }, [playOpacity]);

  useEffect(() => {
    void boot();
  }, [boot]);

  const onPlay = async () => {
    if (starting || !ready) return;
    setStarting(true);
    await stopTheme();
    const needsSetup = await needsPlayerSetup();
    navigation.replace(needsSetup ? 'PlayerSetup' : 'Inbox');
  };

  return (
    <View style={styles.wrap}>
      <Animated.View
        style={[
          styles.center,
          { opacity: fade, transform: [{ scale: titlePulse }] },
        ]}
      >
        <Text style={styles.brand}>DARKSOOT</Text>
        <Text style={styles.subtitle}>Capítulo 1</Text>
      </Animated.View>

      <View style={styles.footer}>
        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.error}>{error}</Text>
            <Pressable onPress={boot} hitSlop={12}>
              <Text style={styles.retryText}>Tentar novamente</Text>
            </Pressable>
          </View>
        ) : !ready ? (
          <ActivityIndicator color={ACCENT} />
        ) : (
          <Animated.View style={{ opacity: playOpacity }}>
            <Pressable
              onPress={() => {
                void onPlay();
              }}
              hitSlop={16}
              disabled={starting}
              style={({ pressed }) => pressed && styles.playPressed}
            >
              <Text style={styles.play}>JOGAR</Text>
            </Pressable>
          </Animated.View>
        )}
      </View>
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
  center: { alignItems: 'center' },
  brand: {
    color: '#fff',
    fontSize: 42,
    fontWeight: '900',
    letterSpacing: 8,
  },
  subtitle: {
    color: ACCENT,
    marginTop: 12,
    fontSize: 14,
    letterSpacing: 4,
    fontWeight: '600',
  },
  footer: {
    position: 'absolute',
    bottom: 96,
    alignItems: 'center',
    width: '100%',
  },
  play: {
    color: '#fff',
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: 10,
  },
  playPressed: { opacity: 0.55 },
  errorBox: { alignItems: 'center', paddingHorizontal: 16 },
  error: {
    color: colors.pink,
    textAlign: 'center',
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 14,
  },
  retryText: {
    color: ACCENT,
    fontWeight: '700',
    fontSize: 16,
    letterSpacing: 1,
  },
});
