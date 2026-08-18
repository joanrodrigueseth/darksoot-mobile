import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatPhoneDate, formatPhoneTime } from './clock';
import { useI18n } from '../i18n/I18nContext';
import { playPhoneUnlock } from '../audio/sounds';

type Props = {
  onUnlock: () => void;
};

export function LockScreen({ onUnlock }: Props) {
  const { t } = useI18n();
  const [now, setNow] = useState(() => new Date());
  const translateY = useRef(new Animated.Value(0)).current;
  const fingerScale = useRef(new Animated.Value(1)).current;
  const fingerGlow = useRef(new Animated.Value(0)).current;
  const unlocking = useRef(false);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const unlock = () => {
    if (unlocking.current) return;
    unlocking.current = true;
    void playPhoneUnlock();
    Animated.timing(translateY, {
      toValue: -640,
      duration: 240,
      useNativeDriver: true,
    }).start(() => onUnlock());
  };

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dy) > 8 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderMove: (_, g) => {
        if (g.dy < 0) translateY.setValue(g.dy);
      },
      onPanResponderRelease: (_, g) => {
        if (g.dy < -72 || g.vy < -0.7) {
          unlock();
          return;
        }
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
          bounciness: 6,
        }).start();
      },
    }),
  ).current;

  const onFinger = () => {
    Animated.parallel([
      Animated.sequence([
        Animated.timing(fingerScale, {
          toValue: 0.86,
          duration: 90,
          useNativeDriver: true,
        }),
        Animated.timing(fingerScale, {
          toValue: 1.08,
          duration: 160,
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(fingerGlow, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }),
    ]).start(() => unlock());
  };

  return (
    <Animated.View
      style={[styles.wrap, { transform: [{ translateY }] }]}
      {...pan.panHandlers}
    >
      <View style={styles.clockBlock}>
        <Text style={styles.time}>{formatPhoneTime(now)}</Text>
        <Text style={styles.date}>{formatPhoneDate(now)}</Text>
      </View>

      <View style={styles.unlockArea}>
        <Text style={styles.hint}>{t('lock.swipeUp')}</Text>
        <Ionicons name="chevron-up" size={18} color="rgba(255,255,255,0.7)" />

        <Pressable onPress={onFinger} hitSlop={12} style={styles.fingerHit}>
          <Animated.View
            style={[
              styles.fingerRing,
              {
                opacity: fingerGlow,
                transform: [{ scale: fingerScale }],
              },
            ]}
          />
          <Animated.View style={{ transform: [{ scale: fingerScale }] }}>
            <Ionicons name="finger-print" size={42} color="#dbe7f0" />
          </Animated.View>
        </Pressable>
        <Text style={styles.fingerHint}>{t('lock.fingerprint')}</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'space-between',
    paddingTop: 92,
    paddingBottom: 18,
  },
  clockBlock: {
    alignItems: 'center',
  },
  time: {
    color: '#c5dce8',
    fontSize: 72,
    fontWeight: '300',
    letterSpacing: -1.5,
    lineHeight: 78,
  },
  date: {
    color: 'rgba(255,255,255,0.92)',
    fontSize: 16,
    fontWeight: '400',
    marginTop: 2,
    textTransform: 'lowercase',
  },
  unlockArea: {
    alignItems: 'center',
    gap: 6,
    paddingBottom: 8,
  },
  hint: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 13,
    fontWeight: '500',
  },
  fingerHit: {
    marginTop: 10,
    width: 72,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fingerRing: {
    position: 'absolute',
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: 'rgba(92, 225, 255, 0.28)',
    borderWidth: 1.5,
    borderColor: 'rgba(92, 225, 255, 0.7)',
  },
  fingerHint: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 11,
  },
});
