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
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../theme/ThemeContext';

export type NotifyVariant = 'success' | 'error' | 'warning' | 'info';

export type NotifyOptions = {
  title: string;
  message?: string;
  variant?: NotifyVariant;
  /** Auto-dismiss ms. Default 2800. Use 0 to keep until tap. */
  durationMs?: number;
};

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
  { icon: keyof typeof Ionicons.glyphMap; color: string; border: string }
> = {
  success: {
    icon: 'checkmark-circle',
    color: '#4dff88',
    border: 'rgba(77,255,136,0.45)',
  },
  error: {
    icon: 'close-circle',
    color: '#ff5c7a',
    border: 'rgba(255,92,122,0.45)',
  },
  warning: {
    icon: 'warning',
    color: '#ffc14d',
    border: 'rgba(255,193,77,0.45)',
  },
  info: {
    icon: 'information-circle',
    color: '#5ce1ff',
    border: 'rgba(92,225,255,0.45)',
  },
};

function ToastBanner({
  toast,
  onHide,
}: {
  toast: ToastState;
  onHide: () => void;
}) {
  const { colors } = useAppTheme();
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(-18)).current;
  const variant = toast.variant ?? 'info';
  const meta = VARIANT[variant];

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        friction: 8,
        tension: 80,
        useNativeDriver: true,
      }),
    ]).start();

    const duration = toast.durationMs ?? 2800;
    if (duration <= 0) return;

    const t = setTimeout(() => {
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 0,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: -12,
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (finished) onHide();
      });
    }, duration);

    return () => clearTimeout(t);
  }, [toast.id, toast.durationMs, opacity, translateY, onHide]);

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.host,
        {
          paddingTop: 8,
          opacity,
          transform: [{ translateY }],
        },
      ]}
    >
      <Pressable
        onPress={onHide}
        style={({ pressed }) => [
          styles.card,
          {
            borderColor: meta.border,
            backgroundColor: colors.surface,
          },
          pressed && styles.pressed,
        ]}
        accessibilityRole="alert"
      >
        <Ionicons name={meta.icon} size={22} color={meta.color} />
        <View style={styles.textCol}>
          <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
            {toast.title}
          </Text>
          {toast.message ? (
            <Text
              style={[styles.message, { color: colors.textMuted }]}
              numberOfLines={3}
            >
              {toast.message}
            </Text>
          ) : null}
        </View>
      </Pressable>
    </Animated.View>
  );
}

export function AppNotifyProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const seq = useRef(0);

  const show = useCallback((options: NotifyOptions) => {
    seq.current += 1;
    setToast({ ...options, id: seq.current });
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
      {children}
      {toast ? (
        <ToastBanner toast={toast} onHide={() => setToast(null)} />
      ) : null}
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
  host: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 9999,
    elevation: 9999,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 480,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: '#1a1c22',
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    shadowColor: '#000',
    shadowOpacity: 0.45,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  pressed: { opacity: 0.88 },
  textCol: { flex: 1, gap: 2 },
  title: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  message: {
    color: '#b0b0b8',
    fontSize: 13,
    lineHeight: 18,
  },
});
