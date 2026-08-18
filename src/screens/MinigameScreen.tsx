import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Easing,
  Image,
  LayoutAnimation,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { completePendrive } from '../api/client';
import { formatApiError } from '../api/errors';
import { playGameOver, stopGameOver, playMinigameIntro, stopMinigameIntro, playMinigameMove, playMinigameWin } from '../audio/sounds';
import { notifyError, notifySuccess } from '../notify/AppNotify';
import { ensureMinigameAllowed } from '../game/minigameAccess';
import { BinaryRainBackground } from '../components/BinaryRainBackground';
import { gemSource } from '../game/gems';
import {
  COLS,
  MOVE_LIMIT,
  ROWS,
  SCORE_TARGET,
  activateSpecialOnce,
  cascadeOnce,
  clearAndCollapse,
  createBoard,
  expandSpecial,
  isAdjacent,
  planMatches,
  removeCell,
  swapCells,
  type CascadeStep,
  type Cell,
  type Pos,
} from '../game/match3';
import { colors } from '../theme/colors';
import { useI18n } from '../i18n/I18nContext';
import type { UiKey } from '../i18n/ui';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'MinigamePendrive'>;
type FloatScore = { id: number; text: string; anim: Animated.Value };

const { width: WIN_W, height: WIN_H } = Dimensions.get('window');
/** Quase full-bleed; pedras grandes como na referência */
const SIDE_PAD = 8;
const GUTTER = 2;

function wait(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

function animateValue(
  value: Animated.Value,
  toValue: number,
  duration: number,
  easing = Easing.out(Easing.cubic),
): Promise<void> {
  return new Promise((resolve) => {
    Animated.timing(value, {
      toValue,
      duration,
      easing,
      useNativeDriver: true,
    }).start(() => resolve());
  });
}

function neighborFromDelta(
  origin: Pos,
  dx: number,
  dy: number,
  threshold: number,
): Pos | null {
  if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) {
    return null;
  }
  if (Math.abs(dx) > Math.abs(dy)) {
    const c = origin.c + (dx > 0 ? 1 : -1);
    if (c < 0 || c >= COLS) return null;
    return { r: origin.r, c };
  }
  const r = origin.r + (dy > 0 ? 1 : -1);
  if (r < 0 || r >= ROWS) return null;
  return { r, c: origin.c };
}

const EFFECT_HINT: Record<string, UiKey> = {
  match: 'minigame.match',
  hline: 'minigame.hline',
  vline: 'minigame.vline',
  bomb: 'minigame.bomb',
  lightning: 'minigame.lightning',
  rocket: 'minigame.rocket',
};

export function MinigameScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const [gateOk, setGateOk] = useState<boolean | null>(null);

  useEffect(() => {
    let alive = true;
    void (async () => {
      const ok = await ensureMinigameAllowed();
      if (!alive) return;
      if (!ok) {
        if (navigation.canGoBack()) navigation.goBack();
        else navigation.replace('Inbox');
        return;
      }
      setGateOk(true);
    })();
    return () => {
      alive = false;
    };
  }, [navigation]);

  // Tabuleiro o maior possível: ~largura total, limitado pela altura útil
  const headerBlock = 70;
  const footerBlock = 64;
  const hintBlock = 28;
  const availableH =
    WIN_H -
    Math.max(insets.top, 28) -
    insets.bottom -
    headerBlock -
    footerBlock -
    hintBlock -
    20;
  const availableW = WIN_W - SIDE_PAD * 2;
  const STEP = Math.max(
    40,
    Math.min(
      Math.floor(availableW / COLS),
      Math.floor(availableH / ROWS),
    ),
  );
  const CELL = STEP - GUTTER;
  const gridW = COLS * STEP;
  const gridH = ROWS * STEP;

  const [board, setBoard] = useState<Cell[][]>(() => createBoard());
  const [selected, setSelected] = useState<Pos | null>(null);
  const [moves, setMoves] = useState(MOVE_LIMIT);
  const [score, setScore] = useState(0);
  const [hammers, setHammers] = useState(3);
  const [hammerMode, setHammerMode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [won, setWon] = useState(false);
  const [intro, setIntro] = useState(true);
  const [hint, setHint] = useState(() => t('minigame.drag'));
  const [popping, setPopping] = useState<Set<string>>(new Set());
  const [floats, setFloats] = useState<FloatScore[]>([]);
  const [dragging, setDragging] = useState<Pos | null>(null);
  const [flash, setFlash] = useState<null | {
    kind: CascadeStep['effect'];
    row?: number;
    col?: number;
  }>(null);

  const finishingRef = useRef(false);
  const scoreRef = useRef(0);
  const boardRef = useRef(board);
  const busyRef = useRef(false);
  const movesRef = useRef(MOVE_LIMIT);
  const hammersRef = useRef(3);
  const hammerModeRef = useRef(false);
  const wonRef = useRef(false);
  const selectedRef = useRef<Pos | null>(null);
  const dragOrigin = useRef<Pos | null>(null);
  const dragCommitted = useRef(false);
  const floatId = useRef(0);
  const swapFn = useRef<(a: Pos, b: Pos) => Promise<void>>(async () => {});

  const dragTx = useRef(new Animated.Value(0)).current;
  const dragTy = useRef(new Animated.Value(0)).current;
  const popScale = useRef(new Animated.Value(1)).current;
  const flashAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const introBar = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    boardRef.current = board;
  }, [board]);
  useEffect(() => {
    busyRef.current = busy;
  }, [busy]);
  useEffect(() => {
    movesRef.current = moves;
  }, [moves]);
  useEffect(() => {
    hammersRef.current = hammers;
  }, [hammers]);
  useEffect(() => {
    hammerModeRef.current = hammerMode;
  }, [hammerMode]);
  useEffect(() => {
    wonRef.current = won;
  }, [won]);
  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);

  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: Math.min(1, score / SCORE_TARGET),
      duration: 280,
      useNativeDriver: false,
    }).start();
  }, [score, progressAnim]);

  useEffect(() => {
    return () => {
      void stopGameOver();
      void stopMinigameIntro();
    };
  }, []);

  useEffect(() => {
    if (!gateOk || !intro) return;
    introBar.setValue(0);
    void playMinigameIntro();
    const anim = Animated.timing(introBar, {
      toValue: 1,
      duration: 2800,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });
    anim.start(({ finished }) => {
      if (finished) {
        void stopMinigameIntro();
        setIntro(false);
      }
    });
    return () => {
      anim.stop();
    };
  }, [gateOk, intro, introBar]);

  const spawnFloat = (text: string) => {
    const id = ++floatId.current;
    const anim = new Animated.Value(0);
    setFloats((prev) => [...prev, { id, text, anim }]);
    Animated.timing(anim, {
      toValue: 1,
      duration: 700,
      useNativeDriver: true,
    }).start(() => {
      setFloats((prev) => prev.filter((f) => f.id !== id));
    });
  };

  const playFlash = async (step: CascadeStep) => {
    let row: number | undefined;
    let col: number | undefined;
    if (step.effect === 'hline') {
      const first = [...step.clear][0];
      if (first) row = Number(first.split(',')[0]);
    }
    if (step.effect === 'vline') {
      const first = [...step.clear][0];
      if (first) col = Number(first.split(',')[1]);
    }
    if (
      step.effect === 'hline' ||
      step.effect === 'vline' ||
      step.effect === 'bomb' ||
      step.effect === 'lightning' ||
      step.effect === 'rocket'
    ) {
      setFlash({ kind: step.effect, row, col });
      flashAnim.setValue(0);
      await animateValue(flashAnim, 1, 280, Easing.out(Easing.quad));
      setFlash(null);
      flashAnim.setValue(0);
    }
  };

  const finish = async (finalScore: number) => {
    if (finishingRef.current) return;
    finishingRef.current = true;
    setBusy(true);
    try {
      await completePendrive(finalScore);
      notifySuccess(t('minigame.decryptOkTitle'), t('minigame.decryptOk'));
      navigation.replace('Chat', { contactId: 'lowe' });
    } catch (e) {
      finishingRef.current = false;
      notifyError(
        t('error'),
        formatApiError(e, t('error.minigameSave')),
      );
      setBusy(false);
      setWon(false);
    }
  };

  const applyScore = (gain: number, usedMove: boolean) => {
    if (gain > 0) spawnFloat(`+${gain}`);
    const next = scoreRef.current + gain;
    scoreRef.current = next;
    setScore(next);

    let movesLeft = movesRef.current;
    if (usedMove) {
      movesLeft = movesRef.current - 1;
      movesRef.current = movesLeft;
      setMoves(movesLeft);
    }

    if (next >= SCORE_TARGET) {
      setWon(true);
      setHint(t('minigame.decryptComplete'));
      void playMinigameWin();
      void finish(next);
    } else if (usedMove && movesLeft <= 0) {
      setHint(t('minigame.noMoves'));
      void playGameOver();
    }
  };

  const playStep = async (step: CascadeStep) => {
    setHint(t(EFFECT_HINT[step.effect] ?? 'minigame.match'));
    setPopping(step.clear);
    popScale.setValue(1);
    await Promise.all([animateValue(popScale, 0.12, 160), playFlash(step)]);
    LayoutAnimation.configureNext({
      duration: 220,
      update: { type: LayoutAnimation.Types.easeInEaseOut },
      create: {
        type: LayoutAnimation.Types.easeInEaseOut,
        property: LayoutAnimation.Properties.opacity,
      },
    });
    boardRef.current = step.board;
    setBoard(step.board);
    setPopping(new Set());
    popScale.setValue(1);
    await wait(140);
  };

  const playCascadeFrom = async (startBoard: Cell[][], baseGain = 0) => {
    let current = startBoard;
    let total = baseGain;
    for (let i = 0; i < 40; i++) {
      const step = cascadeOnce(current);
      if (!step) break;
      total += step.scoreGain;
      await playStep(step);
      current = step.board;
    }
    return total;
  };

  const performSwap = async (a: Pos, b: Pos) => {
    if (busyRef.current || finishingRef.current || movesRef.current <= 0) return;
    if (!isAdjacent(a, b)) return;

    setBusy(true);
    busyRef.current = true;
    setSelected(null);
    setDragging(a);
    void playMinigameMove();

    const current = boardRef.current;
    const cellA = current[a.r]?.[a.c];
    const cellB = current[b.r]?.[b.c];
    if (!cellA || !cellB) {
      setDragging(null);
      setBusy(false);
      busyRef.current = false;
      return;
    }

    await Promise.all([
      animateValue(dragTx, (b.c - a.c) * STEP, 120),
      animateValue(dragTy, (b.r - a.r) * STEP, 120),
    ]);

    const swapped = swapCells(current, a, b);
    dragTx.setValue(0);
    dragTy.setValue(0);
    setDragging(null);
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setBoard(swapped);
    boardRef.current = swapped;
    await wait(50);

    // Após swap: cellA está em b, cellB está em a
    if (cellA.special !== 'none' || cellB.special !== 'none') {
      if (cellA.special !== 'none' && cellB.special !== 'none') {
        const ea = expandSpecial(swapped, b, cellB.color);
        const eb = expandSpecial(swapped, a, cellA.color);
        const clear = new Set([...ea.clear, ...eb.clear]);
        const step: CascadeStep = {
          clear,
          board: clearAndCollapse(swapped, clear),
          scoreGain: clear.size * 45,
          effect: 'bomb',
        };
        await playStep(step);
        const total = await playCascadeFrom(step.board, step.scoreGain);
        applyScore(total, true);
        setBusy(false);
        busyRef.current = false;
        return;
      }

      const specialPos = cellA.special !== 'none' ? b : a;
      const otherColor = cellA.special !== 'none' ? cellB.color : cellA.color;
      const special = cellA.special !== 'none' ? cellA : cellB;
      const combineColor =
        special.special === 'lightning' || special.special === 'rocket'
          ? otherColor
          : undefined;

      const step = activateSpecialOnce(swapped, specialPos, combineColor);
      if (step) {
        await playStep(step);
        const total = await playCascadeFrom(step.board, step.scoreGain);
        applyScore(total, true);
        setBusy(false);
        busyRef.current = false;
        return;
      }
    }

    if (!planMatches(swapped)) {
      setHint(t('minigame.noMatch'));
      await wait(100);
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setBoard(current);
      boardRef.current = current;
      setBusy(false);
      busyRef.current = false;
      return;
    }

    const total = await playCascadeFrom(swapped);
    applyScore(total, true);
    setBusy(false);
    busyRef.current = false;
  };

  swapFn.current = performSwap;

  const onCellTap = async (r: number, c: number) => {
    if (busyRef.current || wonRef.current || movesRef.current <= 0) return;
    if (finishingRef.current) return;

    if (hammerModeRef.current) {
      if (hammersRef.current <= 0) return;
      setBusy(true);
      busyRef.current = true;
      void playMinigameMove();
      const cell = boardRef.current[r][c];
      if (cell.special !== 'none') {
        const step = activateSpecialOnce(boardRef.current, { r, c });
        if (step) {
          await playStep(step);
          const total = await playCascadeFrom(step.board, step.scoreGain);
          setHammers((h) => h - 1);
          setHammerMode(false);
          applyScore(total, true);
          setHint(t('minigame.hammerUsed'));
          setBusy(false);
          busyRef.current = false;
          return;
        }
      }
      const removed = removeCell(boardRef.current, r, c);
      await playStep(removed);
      const total = await playCascadeFrom(removed.board, removed.scoreGain);
      setHammers((h) => h - 1);
      setHammerMode(false);
      applyScore(total, true);
      setHint(t('minigame.hammerUsed'));
      setBusy(false);
      busyRef.current = false;
      return;
    }

    const sel = selectedRef.current;
    if (!sel) {
      setSelected({ r, c });
      setHint(t('minigame.dragNeighbor'));
      return;
    }
    if (sel.r === r && sel.c === c) {
      setSelected(null);
      setHint(t('minigame.drag'));
      return;
    }
    if (!isAdjacent(sel, { r, c })) {
      setSelected({ r, c });
      return;
    }
    await swapFn.current(sel, { r, c });
  };

  const cellPans = useRef(
    Array.from({ length: ROWS }, (_, r) =>
      Array.from({ length: COLS }, (_, c) =>
        PanResponder.create({
          onStartShouldSetPanResponder: () =>
            !busyRef.current &&
            !hammerModeRef.current &&
            !wonRef.current &&
            movesRef.current > 0,
          onMoveShouldSetPanResponder: (_, g) =>
            !busyRef.current &&
            !hammerModeRef.current &&
            (Math.abs(g.dx) > 4 || Math.abs(g.dy) > 4),
          onPanResponderGrant: () => {
            dragOrigin.current = { r, c };
            dragCommitted.current = false;
            setSelected({ r, c });
            setDragging({ r, c });
            dragTx.setValue(0);
            dragTy.setValue(0);
          },
          onPanResponderMove: (_, g) => {
            if (dragCommitted.current || busyRef.current) return;
            const origin = dragOrigin.current;
            if (!origin) return;
            let dx = g.dx;
            let dy = g.dy;
            if (Math.abs(dx) > Math.abs(dy)) {
              dy = 0;
              dx = Math.max(-STEP, Math.min(STEP, dx));
              if (origin.c === 0 && dx < 0) dx = 0;
              if (origin.c === COLS - 1 && dx > 0) dx = 0;
            } else {
              dx = 0;
              dy = Math.max(-STEP, Math.min(STEP, dy));
              if (origin.r === 0 && dy < 0) dy = 0;
              if (origin.r === ROWS - 1 && dy > 0) dy = 0;
            }
            dragTx.setValue(dx);
            dragTy.setValue(dy);
            const target = neighborFromDelta(
              origin,
              g.dx,
              g.dy,
              CELL * 0.3,
            );
            if (target) {
              dragCommitted.current = true;
              const from = origin;
              dragOrigin.current = null;
              void swapFn.current(from, target);
            }
          },
          onPanResponderRelease: (_, g) => {
            if (dragCommitted.current) return;
            const origin = dragOrigin.current;
            dragOrigin.current = null;
            const target = origin
              ? neighborFromDelta(origin, g.dx, g.dy, CELL * 0.3)
              : null;
            if (origin && target) {
              dragCommitted.current = true;
              void swapFn.current(origin, target);
              return;
            }
            setDragging(null);
            Animated.parallel([
              Animated.spring(dragTx, {
                toValue: 0,
                useNativeDriver: true,
                bounciness: 8,
              }),
              Animated.spring(dragTy, {
                toValue: 0,
                useNativeDriver: true,
                bounciness: 8,
              }),
            ]).start();
          },
          onPanResponderTerminate: () => {
            dragOrigin.current = null;
            dragCommitted.current = false;
            setDragging(null);
            dragTx.setValue(0);
            dragTy.setValue(0);
          },
        }),
      ),
    ),
  ).current;

  const retry = () => {
    void stopGameOver();
    finishingRef.current = false;
    scoreRef.current = 0;
    movesRef.current = MOVE_LIMIT;
    const next = createBoard();
    boardRef.current = next;
    setBoard(next);
    setMoves(MOVE_LIMIT);
    setScore(0);
    setHammers(3);
    setHammerMode(false);
    setSelected(null);
    setDragging(null);
    setWon(false);
    setBusy(false);
    busyRef.current = false;
    setPopping(new Set());
    setFlash(null);
    setHint(t('minigame.drag'));
    dragTx.setValue(0);
    dragTy.setValue(0);
  };

  const lost = moves <= 0 && score < SCORE_TARGET && !won;
  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });
  const pad = GUTTER / 2;
  const progressPct = Math.min(100, Math.round((score / SCORE_TARGET) * 100));

  if (!gateOk) {
    return (
      <View style={[styles.wrap, styles.gateCenter]}>
        <ActivityIndicator color="#5ce1ff" size="large" />
      </View>
    );
  }

  const introWidth = introBar.interpolate({
    inputRange: [0, 1],
    outputRange: ['4%', '100%'],
  });

  if (intro) {
    return (
      <View style={styles.wrap}>
        <BinaryRainBackground />
        <View style={[styles.decryptWrap, { paddingTop: Math.max(insets.top, 28) }]}>
          <Pressable
            onPress={() => navigation.goBack()}
            style={styles.backBtn}
            hitSlop={12}
          >
            <Ionicons name="chevron-back" size={28} color="#fff" />
          </Pressable>
          <View style={styles.decryptBody}>
            <View style={styles.decryptChip}>
              <Ionicons name="hardware-chip" size={52} color="#5ce1ff" />
            </View>
            <Text style={styles.decryptKicker}>{t('minigame.decrypting')}</Text>
            <Text style={styles.decryptFile}>{t('minigame.decryptFile')}</Text>
            <View style={styles.decryptBar}>
              <Animated.View style={[styles.decryptBarFill, { width: introWidth }]} />
            </View>
            <Text style={styles.decryptHint}>{t('minigame.decryptReady')}</Text>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.wrap, { paddingTop: 6 }]}>
      <BinaryRainBackground />

      {/* Header no estilo da referência: voltar | decrypt | jogada */}
      <View style={styles.top}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          hitSlop={12}
        >
          <Ionicons name="chevron-back" size={28} color="#fff" />
        </Pressable>

        <View style={styles.centerStat}>
          <Ionicons name="hardware-chip-outline" size={22} color="#fff" />
          <Text style={styles.centerValue}>{progressPct}%</Text>
          <View style={styles.miniBar}>
            <Animated.View
              style={[styles.miniBarFill, { width: progressWidth }]}
            />
          </View>
        </View>

        <View style={styles.movesBox}>
          <Text style={styles.movesLabel}>Jogada</Text>
          <Text style={styles.movesValue}>{moves}</Text>
        </View>
      </View>

      <Text style={styles.hint} numberOfLines={1}>
        {hint}
      </Text>

      {floats.map((f) => (
        <Animated.Text
          key={f.id}
          style={[
            styles.floatScore,
            {
              opacity: f.anim.interpolate({
                inputRange: [0, 0.2, 1],
                outputRange: [0, 1, 0],
              }),
              transform: [
                {
                  translateY: f.anim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [8, -28],
                  }),
                },
              ],
            },
          ]}
        >
          {f.text}
        </Animated.Text>
      ))}

      {/* Tabuleiro grande, quase full-bleed */}
      <View style={styles.boardArea}>
        <View style={[styles.gridFrame, { width: gridW, height: gridH }]}>
          {/* fundo das células (slots escuros) */}
          {Array.from({ length: ROWS * COLS }, (_, i) => {
            const r = Math.floor(i / COLS);
            const c = i % COLS;
            return (
              <View
                key={`slot-${r}-${c}`}
                style={[
                  styles.slot,
                  {
                    width: CELL,
                    height: CELL,
                    left: c * STEP + pad,
                    top: r * STEP + pad,
                  },
                ]}
              />
            );
          })}

          {board.map((row, r) =>
            row.map((cell, c) => {
              const key = `${r},${c}`;
              const isSel = selected?.r === r && selected?.c === c;
              const isPop = popping.has(key);
              const isDrag = dragging?.r === r && dragging?.c === c;
              const transform = isDrag
                ? [
                    { translateX: dragTx },
                    { translateY: dragTy },
                    { scale: 1.06 },
                  ]
                : isPop
                  ? [{ scale: popScale }]
                  : [{ scale: isSel ? 1.05 : 1 }];

              return (
                <Animated.View
                  key={cell.id}
                  {...(hammerMode ? {} : cellPans[r][c].panHandlers)}
                  style={[
                    styles.cell,
                    {
                      width: CELL,
                      height: CELL,
                      left: c * STEP + pad,
                      top: r * STEP + pad,
                      transform,
                      zIndex: isDrag || isSel ? 8 : 1,
                    },
                    isSel && styles.cellSelected,
                    isPop && styles.cellPop,
                  ]}
                >
                  <Pressable
                    onPress={() => {
                      void onCellTap(r, c);
                    }}
                    style={styles.cellHit}
                  >
                    <Image
                      source={gemSource(cell.color, cell.special)}
                      style={{ width: CELL * 0.96, height: CELL * 0.96 }}
                      resizeMode="contain"
                    />
                  </Pressable>
                </Animated.View>
              );
            }),
          )}

          {flash ? (
            <Animated.View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                {
                  opacity: flashAnim.interpolate({
                    inputRange: [0, 0.3, 1],
                    outputRange: [0, 1, 0],
                  }),
                },
              ]}
            >
              {flash.kind === 'hline' && flash.row != null ? (
                <LinearGradient
                  colors={[
                    'transparent',
                    'rgba(255,255,255,0.95)',
                    'transparent',
                  ]}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    top: flash.row * STEP + pad,
                    height: CELL,
                  }}
                />
              ) : null}
              {flash.kind === 'vline' && flash.col != null ? (
                <LinearGradient
                  colors={[
                    'transparent',
                    'rgba(255,255,255,0.95)',
                    'transparent',
                  ]}
                  start={{ x: 0.5, y: 0 }}
                  end={{ x: 0.5, y: 1 }}
                  style={{
                    position: 'absolute',
                    top: 0,
                    bottom: 0,
                    left: flash.col * STEP + pad,
                    width: CELL,
                  }}
                />
              ) : null}
              {flash.kind === 'bomb' ||
              flash.kind === 'lightning' ||
              flash.kind === 'rocket' ? (
                <View style={styles.flashBurst}>
                  <LinearGradient
                    colors={[
                      'rgba(255,255,255,0.55)',
                      'rgba(155,92,255,0.3)',
                      'transparent',
                    ]}
                    style={styles.flashBurstFill}
                  />
                </View>
              ) : null}
            </Animated.View>
          ) : null}
        </View>
      </View>

      <View
        style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 10) }]}
      >
        <View>
          <Text style={styles.scoreLabel}>SCORE</Text>
          <Text style={styles.scoreValue}>{score}</Text>
        </View>
        <Pressable
          onPress={() => {
            if (hammers <= 0 || busy || won) return;
            setHammerMode((v) => !v);
            setHint(
              hammerMode ? t('minigame.drag') : t('minigame.tapDestroy'),
            );
          }}
          style={[styles.booster, hammerMode && styles.boosterActive]}
        >
          <Ionicons name="hammer" size={24} color="#fff" />
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{hammers}</Text>
          </View>
        </Pressable>
      </View>

      {lost ? (
        <View style={styles.overlay}>
          <Text style={styles.overlayTitle}>{t('minigame.decryptFail')}</Text>
          <Pressable style={styles.retryBtn} onPress={retry}>
            <Text style={styles.retryText}>{t('common.retry')}</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#0a0a0c' },
  gateCenter: { alignItems: 'center', justifyContent: 'center' },
  decryptWrap: { flex: 1 },
  decryptBody: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 36,
    paddingBottom: 80,
  },
  decryptChip: {
    width: 108,
    height: 108,
    borderRadius: 28,
    borderWidth: 1.5,
    borderColor: 'rgba(92,225,255,0.45)',
    backgroundColor: 'rgba(92,225,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 28,
  },
  decryptKicker: {
    color: '#5ce1ff',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 3,
    textTransform: 'uppercase',
  },
  decryptFile: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '800',
    marginTop: 10,
    fontVariant: ['tabular-nums'],
  },
  decryptBar: {
    marginTop: 28,
    width: '100%',
    maxWidth: 280,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.12)',
    overflow: 'hidden',
  },
  decryptBarFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: '#5ce1ff',
  },
  decryptHint: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 13,
    marginTop: 16,
    letterSpacing: 1.2,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    minHeight: 56,
  },
  backBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerStat: {
    alignItems: 'center',
    minWidth: 88,
  },
  centerValue: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '800',
    marginTop: 2,
  },
  miniBar: {
    marginTop: 4,
    width: 72,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#2a2a30',
    overflow: 'hidden',
  },
  miniBarFill: { height: '100%', backgroundColor: colors.cyan },
  movesBox: { alignItems: 'center', minWidth: 64 },
  movesLabel: { color: '#fff', fontSize: 13, fontWeight: '600' },
  movesValue: { color: '#fff', fontSize: 26, fontWeight: '800', marginTop: 2 },
  hint: {
    color: colors.textMuted,
    textAlign: 'center',
    fontSize: 12,
    marginTop: 4,
    marginBottom: 6,
    paddingHorizontal: 16,
  },
  floatScore: {
    position: 'absolute',
    alignSelf: 'center',
    top: 100,
    color: colors.cyan,
    fontWeight: '800',
    fontSize: 22,
    zIndex: 20,
  },
  boardArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridFrame: {
    backgroundColor: '#141418',
    borderRadius: 6,
    overflow: 'hidden',
  },
  slot: {
    position: 'absolute',
    borderRadius: 6,
    backgroundColor: '#0c0c10',
  },
  cell: {
    position: 'absolute',
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellHit: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellSelected: {
    borderRadius: 8,
    backgroundColor: 'rgba(92,225,255,0.12)',
  },
  cellPop: {
    backgroundColor: 'rgba(255,77,154,0.18)',
  },
  flashBurst: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flashBurstFill: { width: '85%', height: '85%', borderRadius: 999 },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  scoreLabel: {
    color: colors.textMuted,
    fontWeight: '700',
    letterSpacing: 1,
    fontSize: 11,
  },
  scoreValue: { color: '#fff', fontSize: 26, fontWeight: '800' },
  booster: {
    width: 56,
    height: 56,
    borderRadius: 14,
    backgroundColor: '#1c1c22',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#2a2a32',
  },
  boosterActive: { borderWidth: 2, borderColor: colors.cyan },
  badge: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    backgroundColor: colors.pink,
    borderRadius: 8,
    minWidth: 18,
    paddingHorizontal: 4,
    alignItems: 'center',
  },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.78)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlayTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 16,
  },
  retryBtn: {
    backgroundColor: colors.purple,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  retryText: { color: '#fff', fontWeight: '700' },
});
