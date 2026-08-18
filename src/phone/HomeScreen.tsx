import React, { useEffect, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PHONE_APPS } from './catalog';
import { formatPhoneDate, formatPhoneTime } from './clock';
import type { PhoneAppId } from './types';
import { useI18n } from '../i18n/I18nContext';
import type { UiKey } from '../i18n/ui';

type Props = {
  onOpenApp: (id: PhoneAppId) => void;
};

export function HomeScreen({ onOpenApp }: Props) {
  const [now, setNow] = useState(() => new Date());
  const { t } = useI18n();

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <ScrollView
      style={styles.wrap}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.clockBlock}>
        <Text style={styles.time}>{formatPhoneTime(now)}</Text>
        <Text style={styles.date}>{formatPhoneDate(now)}</Text>
      </View>

      <View style={styles.grid}>
        {PHONE_APPS.map((app) => (
          <Pressable
            key={app.id}
            onPress={() => onOpenApp(app.id)}
            style={({ pressed }) => [styles.cell, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={t(`app.${app.id}` as UiKey)}
          >
            <View style={[styles.icon, { backgroundColor: app.color }]}>
              {app.image ? (
                <Image source={app.image} style={styles.image} />
              ) : (
                <Ionicons name={app.icon!} size={26} color="#fff" />
              )}
            </View>
            <Text style={styles.label} numberOfLines={1}>
              {t(`app.${app.id}` as UiKey)}
            </Text>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  content: {
    paddingTop: 62,
    paddingHorizontal: 14,
    paddingBottom: 20,
  },
  clockBlock: {
    alignItems: 'center',
    marginBottom: 28,
  },
  time: {
    color: '#c5dce8',
    fontSize: 58,
    fontWeight: '300',
    letterSpacing: -1.2,
    lineHeight: 70,
  },
  date: {
    color: 'rgba(255,255,255,0.92)',
    fontSize: 15,
    marginTop: 2,
    textTransform: 'lowercase',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 18,
  },
  cell: {
    width: '25%',
    alignItems: 'center',
    gap: 6,
  },
  icon: {
    width: 54,
    height: 54,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: { width: 54, height: 54 },
  label: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '500',
    textAlign: 'center',
    width: '100%',
    paddingHorizontal: 2,
  },
  pressed: { opacity: 0.75 },
});
