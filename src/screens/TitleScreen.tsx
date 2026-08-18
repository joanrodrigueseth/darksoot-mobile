import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEventListener } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import { API_URL, ensureGuestAuth } from '../api/client';
import { playTheme, stopTheme } from '../audio/sounds';
import { needsPlayerSetup } from '../profile/storage';
import { colors } from '../theme/colors';
import { Fonts } from '../theme/fonts';
import { useI18n } from '../i18n/I18nContext';
import type { RootStackParamList } from '../navigation/types';

const titleLoop = require('../../assets/videos/title_loop.mp4');

const MIN_TITLE_MS = 1800;
const ACCENT = '#5ce1ff';

type Props = NativeStackScreenProps<RootStackParamList, 'Title'>;

/**
 * Splash 2: vídeo em loop + música theme + nome do jogo + loading.
 * Após carregar: botão texto JOGAR.
 */
export function TitleScreen({ navigation }: Props) {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const playOpacity = useRef(new Animated.Value(0)).current;
  const playPulse = useRef(new Animated.Value(0)).current;
  const playLoopRef = useRef<Animated.CompositeAnimation | null>(null);
  const aliveRef = useRef(true);
  const startingRef = useRef(false);

  // Mesmo padrão do BootScreen (require direto) — Asset/URI atrasado falhava no Android.
  const player = useVideoPlayer(titleLoop, (p) => {
    p.loop = true;
    p.muted = true;
    p.audioMixingMode = 'mixWithOthers';
    p.play();
  });

  useEffect(() => {
    startingRef.current = starting;
  }, [starting]);

  useEventListener(player, 'statusChange', ({ status, error: playError }) => {
    if (status === 'readyToPlay' && !startingRef.current) {
      try {
        player.loop = true;
        player.muted = true;
        player.audioMixingMode = 'mixWithOthers';
        player.play();
      } catch {
        // ignore
      }
    }
    if (status === 'error' && playError) {
      console.warn('Title video error', playError.message);
    }
  });

  // Re-play após o theme.mp3 tomar o foco de áudio no Android.
  useEffect(() => {
    const id = setInterval(() => {
      if (startingRef.current || !aliveRef.current) return;
      try {
        if (!player.playing) {
          player.muted = true;
          player.audioMixingMode = 'mixWithOthers';
          player.play();
        }
      } catch {
        // ignore
      }
    }, 800);
    return () => clearInterval(id);
  }, [player]);

  useEffect(() => {
    aliveRef.current = true;
    void playTheme();

    return () => {
      aliveRef.current = false;
      playLoopRef.current?.stop();
      void stopTheme();
    };
  }, []);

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
      try {
        player.muted = true;
        player.audioMixingMode = 'mixWithOthers';
        player.play();
      } catch {
        // ignore
      }
      Animated.timing(playOpacity, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (!finished || !aliveRef.current) return;
        playLoopRef.current?.stop();
        playLoopRef.current = Animated.loop(
          Animated.sequence([
            Animated.timing(playPulse, {
              toValue: 1,
              duration: 1200,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: true,
            }),
            Animated.timing(playPulse, {
              toValue: 0,
              duration: 1200,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: true,
            }),
          ]),
        );
        playLoopRef.current.start();
      });
    } catch (e) {
      if (!aliveRef.current) return;
      const msg = e instanceof Error ? e.message : t('title.connectFail');
      setError(`${msg}\n\nAPI: ${API_URL}\n${t('title.runDocker')}`);
    }
  }, [playOpacity, playPulse, player, t]);

  useEffect(() => {
    void boot();
  }, [boot]);

  const onPlay = async () => {
    if (starting || !ready) return;
    setStarting(true);
    try {
      player.pause();
    } catch {
      // ignore
    }
    await stopTheme();
    const needsSetup = await needsPlayerSetup();
    navigation.replace(needsSetup ? 'PlayerSetup' : 'Inbox');
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.videoLayer} pointerEvents="none">
        <VideoView
          style={styles.video}
          player={player}
          contentFit="cover"
          nativeControls={false}
          allowsPictureInPicture={false}
          surfaceType="textureView"
          playsInline
        />
      </View>
      <View style={styles.veil} pointerEvents="none" />
      <View
        style={[
          styles.hero,
          { bottom: Math.max(insets.bottom, 16) + 72 },
        ]}
        pointerEvents="box-none"
      >
        <View style={styles.center}>
          <Text style={styles.brand}>DARKSOOT</Text>
        </View>

        <View style={styles.cta}>
          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.error}>{error}</Text>
              <Pressable onPress={boot} hitSlop={12}>
                <Text style={styles.retryText}>{t('title.retry')}</Text>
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
                <Animated.View
                  style={{
                    transform: [
                      {
                        scale: playPulse.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0.97, 1.05],
                        }),
                      },
                    ],
                  }}
                >
                  <Animated.Text
                    style={[
                      styles.play,
                      styles.playGlow,
                      {
                        opacity: playPulse.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0.25, 0.9],
                        }),
                      },
                    ]}
                  >
                    {t('title.play')}
                  </Animated.Text>
                  <Animated.Text
                    style={[
                      styles.play,
                      {
                        opacity: playPulse.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0.7, 1],
                        }),
                      },
                    ]}
                  >
                    {t('title.play')}
                  </Animated.Text>
                </Animated.View>
              </Pressable>
            </Animated.View>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    backgroundColor: '#000000',
  },
  videoLayer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 0,
  },
  video: {
    width: '100%',
    height: '100%',
  },
  veil: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.22)',
    zIndex: 1,
  },
  hero: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 2,
  },
  center: { alignItems: 'center' },
  brand: {
    color: '#fff',
    fontFamily: Fonts.titleBrand,
    fontSize: 44,
    letterSpacing: 10,
    textAlign: 'center',
  },
  cta: {
    marginTop: 18,
    alignItems: 'center',
    minHeight: 44,
    justifyContent: 'center',
  },
  play: {
    color: '#E8E6C3',
    fontFamily: Fonts.titlePlay,
    fontSize: 36,
    letterSpacing: 8,
    textAlign: 'center',
    textShadowColor: 'rgba(232, 230, 195, 0.55)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  playGlow: {
    position: 'absolute',
    left: 0,
    right: 0,
    color: '#FFF8D6',
    textShadowColor: 'rgba(232, 230, 195, 0.95)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 22,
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
