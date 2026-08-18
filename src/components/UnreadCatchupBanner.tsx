import React, { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  PanResponder,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Fonts } from '../theme/fonts';
import { useAppTheme } from '../theme/ThemeContext';
import { useI18n } from '../i18n/I18nContext';

type Props = {
  count: number;
  onDismiss: () => void;
};

const DISMISS_X = 88;
const DISMISS_V = 0.75;

export function UnreadCatchupBanner({ count, onDismiss }: Props) {
  const { colors, scheme } = useAppTheme();
  const { t } = useI18n();
  const translateX = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(0)).current;
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;
  const swipeFade = translateX.interpolate({
    inputRange: [-240, 0, 240],
    outputRange: [0.15, 1, 0.15],
    extrapolate: 'clamp',
  });

  const label =
    count <= 1
      ? t('chat.unreadOne')
      : t('chat.unreadMany', { count });

  const pillBg =
    scheme === 'light' ? 'rgba(255,255,255,0.78)' : 'rgba(12, 14, 18, 0.62)';
  const pillBorder =
    scheme === 'light' ? 'rgba(18, 20, 26, 0.08)' : 'rgba(255,255,255,0.12)';

  useEffect(() => {
    translateX.setValue(0);
    fade.setValue(0);
    Animated.timing(fade, {
      toValue: 1,
      duration: 260,
      useNativeDriver: true,
    }).start();
  }, [count, fade, translateX]);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) =>
          Math.abs(g.dx) > 6 && Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderMove: (_, g) => {
          translateX.setValue(g.dx);
        },
        onPanResponderRelease: (_, g) => {
          const shouldDismiss =
            Math.abs(g.dx) > DISMISS_X || Math.abs(g.vx) > DISMISS_V;
          if (shouldDismiss) {
            const dir = g.dx === 0 ? (g.vx >= 0 ? 1 : -1) : g.dx > 0 ? 1 : -1;
            Animated.parallel([
              Animated.timing(translateX, {
                toValue: dir * 320,
                duration: 180,
                useNativeDriver: true,
              }),
              Animated.timing(fade, {
                toValue: 0,
                duration: 180,
                useNativeDriver: true,
              }),
            ]).start(() => onDismissRef.current());
            return;
          }
          Animated.spring(translateX, {
            toValue: 0,
            useNativeDriver: true,
            bounciness: 8,
          }).start();
        },
        onPanResponderTerminate: () => {
          Animated.spring(translateX, {
            toValue: 0,
            useNativeDriver: true,
            bounciness: 6,
          }).start();
        },
      }),
    [fade, translateX],
  );

  if (count <= 0) return null;

  return (
    <Animated.View
      {...pan.panHandlers}
      style={[
        styles.row,
        {
          transform: [{ translateX }],
          opacity: Animated.multiply(fade, swipeFade),
        },
      ]}
    >
      <View style={[styles.line, { backgroundColor: colors.border }]} />
      <View
        style={[
          styles.pill,
          { backgroundColor: pillBg, borderColor: pillBorder },
        ]}
      >
        <Text style={[styles.label, { color: colors.textMuted }]}>{label}</Text>
      </View>
      <View style={[styles.line, { backgroundColor: colors.border }]} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 10,
  },
  line: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  label: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    letterSpacing: 0.2,
    textAlign: 'center',
  },
});
