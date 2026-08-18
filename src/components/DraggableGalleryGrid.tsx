import React, { useEffect, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import {
  GestureHandlerRootView,
  PanGestureHandler,
  State,
  type PanGestureHandlerGestureEvent,
  type PanGestureHandlerStateChangeEvent,
} from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';
import { guessMediaKind } from './MediaViewerModal';

const COLS = 3;

type Props = {
  uris: string[];
  cell: number;
  surfaceColor: string;
  onReorder: (next: string[]) => void;
  onOpen: (uri: string) => void;
  onRemove?: (uri: string) => void;
  onDraggingChange?: (dragging: boolean) => void;
};

function moveItem(list: string[], from: number, to: number): string[] {
  if (from === to || from < 0 || to < 0) return list;
  const next = list.slice();
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

export function DraggableGalleryGrid({
  uris,
  cell,
  surfaceColor,
  onReorder,
  onOpen,
  onRemove,
  onDraggingChange,
}: Props) {
  const [order, setOrder] = useState(uris);
  const orderRef = useRef(order);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [finger, setFinger] = useState({ x: 0, y: 0 });
  const gridRef = useRef<View>(null);
  const gridOrigin = useRef({ x: 0, y: 0 });
  const dragIndexRef = useRef<number | null>(null);
  const didDragRef = useRef(false);

  useEffect(() => {
    setOrder(uris);
    orderRef.current = uris;
  }, [uris]);

  useEffect(() => {
    orderRef.current = order;
  }, [order]);

  const measureGrid = (cb?: () => void) => {
    gridRef.current?.measureInWindow((x, y) => {
      gridOrigin.current = { x, y };
      cb?.();
    });
  };

  const indexAt = (absX: number, absY: number) => {
    const count = orderRef.current.length;
    if (count === 0 || cell <= 0) return 0;
    const x = absX - gridOrigin.current.x;
    const y = absY - gridOrigin.current.y;
    const col = Math.min(COLS - 1, Math.max(0, Math.floor(x / cell)));
    const maxRow = Math.ceil(count / COLS) - 1;
    const row = Math.min(maxRow, Math.max(0, Math.floor(y / cell)));
    return Math.min(count - 1, row * COLS + col);
  };

  const onStateChange = (e: PanGestureHandlerStateChangeEvent) => {
    const { state, absoluteX, absoluteY } = e.nativeEvent;
    if (state === State.ACTIVE) {
      measureGrid(() => {
        const i = indexAt(absoluteX, absoluteY);
        didDragRef.current = true;
        dragIndexRef.current = i;
        setDragIndex(i);
        setFinger({ x: absoluteX, y: absoluteY });
        onDraggingChange?.(true);
      });
      return;
    }
    if (
      state === State.END ||
      state === State.CANCELLED ||
      state === State.FAILED
    ) {
      const next = orderRef.current;
      const changed =
        next.length === uris.length && next.some((u, i) => u !== uris[i]);
      if (changed) onReorder(next);
      dragIndexRef.current = null;
      setDragIndex(null);
      onDraggingChange?.(false);
      setTimeout(() => {
        didDragRef.current = false;
      }, 80);
    }
  };

  const onGesture = (e: PanGestureHandlerGestureEvent) => {
    const { absoluteX, absoluteY } = e.nativeEvent;
    setFinger({ x: absoluteX, y: absoluteY });
    const from = dragIndexRef.current;
    if (from == null) return;
    const to = indexAt(absoluteX, absoluteY);
    if (to === from) return;
    const next = moveItem(orderRef.current, from, to);
    orderRef.current = next;
    dragIndexRef.current = to;
    setOrder(next);
    setDragIndex(to);
  };

  const draggingUri = dragIndex != null ? order[dragIndex] : null;

  return (
    <GestureHandlerRootView style={styles.root}>
      <PanGestureHandler
        activateAfterLongPress={280}
        onHandlerStateChange={onStateChange}
        onGestureEvent={onGesture}
      >
        <View
          ref={gridRef}
          style={styles.grid}
          onLayout={() => measureGrid()}
        >
          {order.map((uri, i) => {
            const isVideo = guessMediaKind(uri) === 'video';
            const isLifted = dragIndex === i;
            return (
              <Pressable
                key={`${uri}_${i}`}
                onPress={() => {
                  if (didDragRef.current) return;
                  onOpen(uri);
                }}
                style={[
                  styles.cell,
                  {
                    width: cell,
                    height: cell,
                    backgroundColor: surfaceColor,
                    opacity: isLifted ? 0.35 : 1,
                  },
                ]}
              >
                {isVideo ? (
                  <View style={[styles.thumb, styles.videoThumb]}>
                    <Ionicons name="videocam" size={28} color="#fff" />
                  </View>
                ) : (
                  <Image source={{ uri }} style={styles.thumb} />
                )}
                {isVideo ? (
                  <View style={styles.playBadge}>
                    <Ionicons name="play" size={12} color="#fff" />
                  </View>
                ) : null}
                {onRemove ? (
                  <Pressable
                    onPress={() => onRemove(uri)}
                    hitSlop={8}
                    style={styles.removeBtn}
                    accessibilityLabel="Remover mídia"
                  >
                    <Ionicons name="close" size={12} color="#fff" />
                  </Pressable>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </PanGestureHandler>

      {draggingUri != null ? (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <View
            style={[
              styles.lifted,
              {
                width: cell,
                height: cell,
                left: finger.x - gridOrigin.current.x - cell / 2,
                top: finger.y - gridOrigin.current.y - cell / 2,
              },
            ]}
          >
            {guessMediaKind(draggingUri) === 'video' ? (
              <View style={[styles.thumb, styles.videoThumb]}>
                <Ionicons name="videocam" size={28} color="#fff" />
              </View>
            ) : (
              <Image source={{ uri: draggingUri }} style={styles.thumb} />
            )}
          </View>
        </View>
      ) : null}
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { width: '100%' },
  grid: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: { overflow: 'hidden' },
  thumb: { width: '100%', height: '100%' },
  videoThumb: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#222228',
  },
  playBadge: {
    position: 'absolute',
    right: 8,
    bottom: 8,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeBtn: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lifted: {
    position: 'absolute',
    overflow: 'hidden',
    borderRadius: 8,
    elevation: 12,
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    transform: [{ scale: 1.06 }],
  },
});
