import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Image,
  Modal,
  PanResponder,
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
  const [paused, setPaused] = useState(false);
  const videoSource = toVideoSource(source);
  const player = useVideoPlayer(videoSource, (p) => {
    p.loop = true;
    p.muted = false;
    if (active) p.play();
  });

  useEffect(() => {
    if (active && !paused) {
      player.play();
    } else {
      player.pause();
    }
  }, [active, paused, player]);

  return (
    <Pressable
      style={styles.media}
      onPress={() => setPaused((p) => !p)}
      accessibilityRole="button"
      accessibilityLabel={paused ? 'Reproduzir' : 'Pausar'}
    >
      <VideoView
        style={StyleSheet.absoluteFill}
        player={player}
        contentFit="contain"
        nativeControls={false}
        pointerEvents="none"
        allowsPictureInPicture={false}
        fullscreenOptions={{ enable: false }}
      />
      {paused ? (
        <View style={styles.pauseHint} pointerEvents="none">
          <Ionicons name="play" size={36} color="#fff" />
        </View>
      ) : null}
    </Pressable>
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
  const dragX = useRef(new Animated.Value(0)).current;
  const count = safeItems.length;

  useEffect(() => {
    if (visible) {
      const clamped = Math.max(
        0,
        Math.min(initialIndex, Math.max(count - 1, 0)),
      );
      setIndex(clamped);
      dragX.setValue(0);
    }
  }, [visible, initialIndex, count, dragX]);

  const goPrev = () => {
    if (count < 2) return;
    setIndex((i) => (i - 1 + count) % count);
  };
  const goNext = () => {
    if (count < 2) return;
    setIndex((i) => (i + 1) % count);
  };

  const finishSwipe = (dir: -1 | 1) => {
    Animated.timing(dragX, {
      toValue: dir * -WIN_W,
      duration: 180,
      useNativeDriver: true,
    }).start(() => {
      setIndex((i) => {
        if (count < 2) return i;
        return dir > 0 ? (i + 1) % count : (i - 1 + count) % count;
      });
      dragX.setValue(0);
    });
  };
  const finishSwipeRef = useRef(finishSwipe);
  finishSwipeRef.current = finishSwipe;

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) =>
          count > 1 &&
          Math.abs(g.dx) > 10 &&
          Math.abs(g.dx) > Math.abs(g.dy) * 1.15,
        onPanResponderMove: (_, g) => {
          dragX.setValue(g.dx);
        },
        onPanResponderRelease: (_, g) => {
          if (count < 2) {
            dragX.setValue(0);
            return;
          }
          const next = g.dx < -48 || g.vx < -0.45;
          const prev = g.dx > 48 || g.vx > 0.45;
          if (next) finishSwipeRef.current(1);
          else if (prev) finishSwipeRef.current(-1);
          else {
            Animated.spring(dragX, {
              toValue: 0,
              friction: 8,
              useNativeDriver: true,
            }).start();
          }
        },
        onPanResponderTerminate: () => {
          Animated.spring(dragX, {
            toValue: 0,
            friction: 8,
            useNativeDriver: true,
          }).start();
        },
      }),
    [count, dragX],
  );

  if (!visible || count === 0) {
    return null;
  }

  const current = safeItems[index] ?? safeItems[0];
  const hasMany = count > 1;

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

        <View style={styles.stage} {...pan.panHandlers}>
          <Animated.View
            style={[
              styles.mediaWrap,
              { transform: [{ translateX: dragX }] },
            ]}
          >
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
          </Animated.View>

          {hasMany ? (
            <>
              <Pressable
                onPress={() => {
                  dragX.setValue(0);
                  goPrev();
                }}
                style={[styles.navHit, styles.navLeft]}
                accessibilityLabel="Anterior"
              >
                <View style={styles.navChip}>
                  <Ionicons name="chevron-back" size={26} color="#fff" />
                </View>
              </Pressable>
              <Pressable
                onPress={() => {
                  dragX.setValue(0);
                  goNext();
                }}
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
  mediaWrap: {
    width: WIN_W,
    height: WIN_H * 0.78,
    alignItems: 'center',
    justifyContent: 'center',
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
    zIndex: 3,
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
  pauseHint: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
