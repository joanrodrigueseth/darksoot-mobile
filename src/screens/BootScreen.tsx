import React, { useEffect, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useEventListener } from 'expo';
import { useFonts, Raleway_300Light_Italic } from '@expo-google-fonts/raleway';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useI18n } from '../i18n/I18nContext';
import type { RootStackParamList } from '../navigation/types';

const studioVideo = require('../../assets/videos/studiobluegems.mp4');

type Props = NativeStackScreenProps<RootStackParamList, 'Boot'>;

/** Splash 1: vídeo Bluegems Studios + aviso legal → Title */
export function BootScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const finishedRef = useRef(false);
  const [fontsLoaded] = useFonts({ Raleway_300Light_Italic });

  const player = useVideoPlayer(studioVideo, (p) => {
    p.loop = false;
    p.muted = false;
    p.play();
  });

  const goTitle = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    try {
      player.pause();
    } catch {
      // ignore
    }
    // Pequeno atraso para liberar a Surface do Android antes do Title montar.
    setTimeout(() => navigation.replace('Title'), 250);
  };

  useEventListener(player, 'playToEnd', goTitle);

  useEffect(() => {
    // Fallback se o evento de fim não disparar
    const t = setTimeout(goTitle, 5500);
    return () => clearTimeout(t);
  }, []);

  return (
    <View style={styles.wrap}>
      <View style={styles.videoFrame}>
        <VideoView
          style={styles.video}
          player={player}
          contentFit="contain"
          nativeControls={false}
          allowsPictureInPicture={false}
          surfaceType="textureView"
        />
      </View>

      <View
        style={[
          styles.disclaimerWrap,
          { paddingBottom: Math.max(insets.bottom, 20) + 48 },
        ]}
        pointerEvents="none"
      >
        <Text
          style={[
            styles.disclaimerText,
            fontsLoaded && { fontFamily: 'Raleway_300Light_Italic' },
          ]}
        >
          {t('boot.disclaimer')}
        </Text>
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
  },
  videoFrame: {
    width: '72%',
    aspectRatio: 9 / 16,
    maxHeight: '58%',
  },
  video: {
    width: '100%',
    height: '100%',
  },
  disclaimerWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 28,
    alignItems: 'center',
  },
  disclaimerText: {
    color: '#ffffff',
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
    fontStyle: 'italic',
    fontWeight: '300',
    maxWidth: 420,
  },
});
