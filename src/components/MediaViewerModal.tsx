import React, { useEffect, useMemo, useState } from 'react';
import {
  Dimensions,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useVideoPlayer, VideoView } from 'expo-video';

export type MediaKind = 'image' | 'video';

export type MediaItem = {
  id: string;
  kind: MediaKind;
  /** Remote/local URI string, or require() number / ImageSource. */
  source: string | number | ImageSourcePropType;
};

type Props = {
  visible: boolean;
  items: MediaItem[];
  initialIndex?: number;
  onClose: () => void;
};

const { width: WIN_W, height: WIN_H } = Dimensions.get('window');

export function guessMediaKind(uriOrKey: string): MediaKind {
  if (/\.(mp4|mov|m4v|webm|mkv)(\?|#|$)/i.test(uriOrKey)) return 'video';
  return 'image';
}

function toImageSource(
  source: MediaItem['source'],
): ImageSourcePropType {
  if (typeof source === 'string') return { uri: source };
  return source as ImageSourcePropType;
}

function toVideoSource(source: MediaItem['source']): string | number {
  if (typeof source === 'string' || typeof source === 'number') return source;
  if (
    source &&
    typeof source === 'object' &&
    'uri' in source &&
    typeof source.uri === 'string'
  ) {
    return source.uri;
  }
  return typeof source === 'number' ? source : '';
}

function VideoPlayerView({
  source,
  active,
}: {
  source: MediaItem['source'];
  active: boolean;
}) {
  const videoSource = toVideoSource(source);
  const player = useVideoPlayer(videoSource, (p) => {
    p.loop = true;
    p.muted = false;
    if (active) p.play();
  });

  useEffect(() => {
    if (active) {
      player.play();
    } else {
      player.pause();
    }
  }, [active, player]);

  return (
    <VideoView
      style={styles.media}
      player={player}
      contentFit="contain"
      nativeControls
      allowsPictureInPicture={false}
      fullscreenOptions={{ enable: true }}
    />
  );
}

export function MediaViewerModal({
  visible,
  items,
  initialIndex = 0,
  onClose,
}: Props) {
  const insets = useSafeAreaInsets();
  const safeItems = useMemo(() => items.filter(Boolean), [items]);
  const [index, setIndex] = useState(initialIndex);

  useEffect(() => {
    if (visible) {
      const clamped = Math.max(
        0,
        Math.min(initialIndex, Math.max(safeItems.length - 1, 0)),
      );
      setIndex(clamped);
    }
  }, [visible, initialIndex, safeItems.length]);

  if (!visible || safeItems.length === 0) {
    return null;
  }

  const current = safeItems[index] ?? safeItems[0];
  const hasMany = safeItems.length > 1;

  const goPrev = () => {
    setIndex((i) => (i - 1 + safeItems.length) % safeItems.length);
  };
  const goNext = () => {
    setIndex((i) => (i + 1) % safeItems.length);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.backdrop}>
        <View
          style={[
            styles.topBar,
            { paddingTop: insets.top + 8, paddingHorizontal: 12 },
          ]}
        >
          <Pressable
            onPress={onClose}
            hitSlop={12}
            style={styles.iconBtn}
            accessibilityLabel="Fechar"
          >
            <Ionicons name="close" size={28} color="#fff" />
          </Pressable>
          <Text style={styles.counter}>
            {index + 1} / {safeItems.length}
          </Text>
          <View style={styles.iconBtn} />
        </View>

        <View style={styles.stage}>
          {current.kind === 'video' ? (
            <VideoPlayerView
              key={current.id}
              source={current.source}
              active={visible}
            />
          ) : (
            <Image
              source={toImageSource(current.source)}
              style={styles.media}
              resizeMode="contain"
            />
          )}

          {hasMany ? (
            <>
              <Pressable
                onPress={goPrev}
                style={[styles.navHit, styles.navLeft]}
                accessibilityLabel="Anterior"
              >
                <View style={styles.navChip}>
                  <Ionicons name="chevron-back" size={26} color="#fff" />
                </View>
              </Pressable>
              <Pressable
                onPress={goNext}
                style={[styles.navHit, styles.navRight]}
                accessibilityLabel="Próximo"
              >
                <View style={styles.navChip}>
                  <Ionicons name="chevron-forward" size={26} color="#fff" />
                </View>
              </Pressable>
            </>
          ) : null}
        </View>

        <View style={{ height: Math.max(insets.bottom, 16) }} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: '#000',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 2,
  },
  iconBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counter: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  stage: {
    flex: 1,
    width: WIN_W,
    justifyContent: 'center',
    alignItems: 'center',
  },
  media: {
    width: WIN_W,
    height: WIN_H * 0.78,
  },
  navHit: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 56,
    justifyContent: 'center',
    alignItems: 'center',
  },
  navLeft: { left: 0 },
  navRight: { right: 0 },
  navChip: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
