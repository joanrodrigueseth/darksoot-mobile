import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  PanResponder,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BlurTargetView, BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { playNotification } from '../audio/sounds';
import { CharacterAvatar } from '../components/CharacterAvatar';
import { useAppStatusBarHeight } from '../components/AppStatusBar';
import { Fonts } from '../theme/fonts';

export type NotifyVariant = 'success' | 'error' | 'warning' | 'info';

export type NotifyOptions = {
  title: string;
  message?: string;
  variant?: NotifyVariant;
  /** Auto-hide delay (ms). Default and max: 3000. */
  durationMs?: number;
  onPress?: () => void;
  avatarKey?: string;
};

const DEFAULT_DURATION_MS = 3000;
const MAX_DURATION_MS = 3000;

type NotifyApi = {
  show: (options: NotifyOptions) => void;
  success: (title: string, message?: string) => void;
  error: (title: string, message?: string) => void;
  warning: (title: string, message?: string) => void;
  info: (title: string, message?: string) => void;
};

type ToastState = NotifyOptions & { id: number };

const NotifyContext = createContext<NotifyApi | null>(null);

let imperativeShow: ((options: NotifyOptions) => void) | null = null;

/** Imperative API — works outside React components after provider mounts. */
export function notify(options: NotifyOptions): void {
  if (!imperativeShow) {
    console.warn('[notify] AppNotifyProvider not mounted', options);
    return;
  }
  imperativeShow(options);
}

export const notifySuccess = (title: string, message?: string) =>
  notify({ title, message, variant: 'success' });
export const notifyError = (title: string, message?: string) =>
  notify({ title, message, variant: 'error' });
export const notifyWarning = (title: string, message?: string) =>
  notify({ title, message, variant: 'warning' });
export const notifyInfo = (title: string, message?: string) =>
  notify({ title, message, variant: 'info' });

const VARIANT: Record<
  NotifyVariant,
  { icon: keyof typeof Ionicons.glyphMap; accent: string }
> = {
  success: { icon: 'checkmark-circle', accent: '#3EE6A0' },
  error: { icon: 'close-circle', accent: '#FF6B8A' },
  warning: { icon: 'alert-circle', accent: '#F5C16C' },
  info: { icon: 'information-circle', accent: '#5ce1ff' },
};

function ToastBanner({
  toast,
  onHide,
  blurTarget,
}: {
  toast: ToastState;
  onHide: () => void;
  blurTarget: React.RefObject<View | null>;
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(-16)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.96)).current;
  const variant = toast.variant ?? 'info';
  const meta = VARIANT[variant];
  const topOffset = useAppStatusBarHeight() + 14;
  const onHideRef = useRef(onHide);
  onHideRef.current = onHide;
  const toastRef = useRef(toast);
  toastRef.current = toast;

  const hideTo = (toX: number, toY: number) => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.timing(translateX, {
        toValue: toX,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: toY,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) onHideRef.current();
    });
  };

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_, g) =>
          Math.abs(g.dx) > 4 || Math.abs(g.dy) > 4,
        onPanResponderMove: (_, g) => {
          translateX.setValue(g.dx);
          translateY.setValue(Math.min(12, g.dy));
          const dist = Math.max(Math.abs(g.dx), Math.max(0, -g.dy));
          opacity.setValue(Math.max(0.25, 1 - dist / 220));
        },
        onPanResponderRelease: (_, g) => {
          const swipeSide =
            Math.abs(g.dx) > 72 || Math.abs(g.vx) > 0.7;
          const swipeUp = g.dy < -36 || g.vy < -0.65;
          const tapped =
            Math.abs(g.dx) < 8 && Math.abs(g.dy) < 8 && Math.abs(g.vx) < 0.2;

          if (swipeSide) {
            const dir = g.dx === 0 ? (g.vx >= 0 ? 1 : -1) : g.dx > 0 ? 1 : -1;
            hideTo(dir * 420, 0);
            return;
          }
          if (swipeUp) {
            hideTo(0, -120);
            return;
          }
          if (tapped && toastRef.current.onPress) {
            toastRef.current.onPress();
            hideTo(0, -80);
            return;
          }
          Animated.parallel([
            Animated.spring(translateX, {
              toValue: 0,
              useNativeDriver: true,
              bounciness: 8,
            }),
            Animated.spring(translateY, {
              toValue: 0,
              useNativeDriver: true,
              bounciness: 8,
            }),
            Animated.timing(opacity, {
              toValue: 1,
              duration: 140,
              useNativeDriver: true,
            }),
          ]).start();
        },
        onPanResponderTerminate: () => {
          Animated.parallel([
            Animated.spring(translateX, {
              toValue: 0,
              useNativeDriver: true,
              bounciness: 6,
            }),
            Animated.spring(translateY, {
              toValue: 0,
              useNativeDriver: true,
              bounciness: 6,
            }),
            Animated.timing(opacity, {
              toValue: 1,
              duration: 120,
              useNativeDriver: true,
            }),
          ]).start();
        },
      }),
    [opacity, translateX, translateY],
  );

  useEffect(() => {
    translateX.setValue(0);
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 240,
        useNativeDriver: true,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        friction: 9,
        tension: 90,
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        friction: 8,
        tension: 80,
        useNativeDriver: true,
      }),
    ]).start();

    const ms = Math.min(
      Math.max(toast.durationMs ?? DEFAULT_DURATION_MS, 0),
      MAX_DURATION_MS,
    );
    const timer = setTimeout(() => hideTo(0, -80), ms);
    return () => clearTimeout(timer);
  }, [toast.id, toast.durationMs, opacity, translateY, translateX, scale]);

  return (
    <Animated.View
      {...pan.panHandlers}
      style={[
        styles.host,
        {
          top: topOffset,
          opacity,
          transform: [{ translateX }, { translateY }, { scale }],
        },
      ]}
      accessibilityRole="alert"
    >
      <View style={styles.card}>
        <BlurView
          intensity={48}
          tint="systemThinMaterialLight"
          blurMethod="dimezisBlurViewSdk31Plus"
          blurTarget={blurTarget}
          style={StyleSheet.absoluteFill}
        />
        <View pointerEvents="none" style={styles.wash} />
        <View style={styles.body} pointerEvents="none">
          {toast.avatarKey ? (
            <CharacterAvatar
              avatarKey={toast.avatarKey}
              name={toast.title}
              size={46}
            />
          ) : (
            <View
              style={[
                styles.iconWrap,
                { backgroundColor: `${meta.accent}33` },
              ]}
            >
              <Ionicons name={meta.icon} size={24} color={meta.accent} />
            </View>
          )}
          <View style={styles.textCol}>
            <Text style={styles.title} numberOfLines={2}>
              {toast.title}
            </Text>
            {toast.message ? (
              <Text style={styles.message} numberOfLines={3}>
                {toast.message}
              </Text>
            ) : null}
          </View>
        </View>
      </View>
    </Animated.View>
  );
}

export function AppNotifyProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const seq = useRef(0);
  const blurTarget = useRef<View | null>(null);

  const show = useCallback((options: NotifyOptions) => {
    seq.current += 1;
    setToast({ ...options, id: seq.current });
    void playNotification();
  }, []);

  const api = useMemo<NotifyApi>(
    () => ({
      show,
      success: (title, message) => show({ title, message, variant: 'success' }),
      error: (title, message) => show({ title, message, variant: 'error' }),
      warning: (title, message) => show({ title, message, variant: 'warning' }),
      info: (title, message) => show({ title, message, variant: 'info' }),
    }),
    [show],
  );

  useEffect(() => {
    imperativeShow = show;
    return () => {
      if (imperativeShow === show) imperativeShow = null;
    };
  }, [show]);

  return (
    <NotifyContext.Provider value={api}>
      <View style={styles.root}>
        <BlurTargetView ref={blurTarget} style={styles.root}>
          {children}
        </BlurTargetView>
        {toast ? (
          <ToastBanner
            toast={toast}
            onHide={() => setToast(null)}
            blurTarget={blurTarget}
          />
        ) : null}
      </View>
    </NotifyContext.Provider>
  );
}

export function useNotify(): NotifyApi {
  const ctx = useContext(NotifyContext);
  if (!ctx) {
    throw new Error('useNotify must be used within AppNotifyProvider');
  }
  return ctx;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  host: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 9999,
    elevation: 9999,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 440,
    borderRadius: 26,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.55)',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  wash: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(255,255,255,0.38)',
  },
  body: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 18,
    paddingVertical: 16,
    minHeight: 72,
  },
  iconWrap: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: { flex: 1, gap: 3 },
  title: {
    fontFamily: Fonts.semibold,
    fontSize: 16,
    letterSpacing: 0.15,
    color: '#1c1c1e',
  },
  message: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: 'rgba(28,28,30,0.62)',
  },
});
