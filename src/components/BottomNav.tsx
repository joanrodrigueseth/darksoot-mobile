import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';

export type HomeTab = 'messages' | 'minigame' | 'profile' | 'apps' | 'shop';

type TabDef = {
  id: HomeTab;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  center?: boolean;
};

const TABS: TabDef[] = [
  { id: 'messages', label: 'MENSAGENS', icon: 'chatbubble-ellipses-outline' },
  { id: 'minigame', label: 'MINIGAME', icon: 'play-outline' },
  { id: 'profile', label: 'PERFIL', icon: 'person', center: true },
  { id: 'apps', label: 'APPS', icon: 'grid-outline' },
  { id: 'shop', label: 'LOJA', icon: 'storefront-outline' },
];

const ACCENT = '#5ce1ff';

type Props = {
  active: HomeTab;
  onChange: (tab: HomeTab) => void;
  badges?: Partial<Record<HomeTab, number>>;
};

function SideTab({
  tab,
  isActive,
  badge,
  onPress,
}: {
  tab: TabDef;
  isActive: boolean;
  badge: number;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.sideItem, pressed && styles.pressed]}
      accessibilityRole="tab"
      accessibilityState={{ selected: isActive }}
    >
      <View style={styles.sideIconWrap}>
        <Ionicons
          name={tab.icon}
          size={22}
          color={isActive ? ACCENT : '#9a9aa0'}
        />
        {badge > 0 ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{badge > 9 ? '9+' : badge}</Text>
          </View>
        ) : null}
      </View>
      <Text
        style={[styles.label, isActive && styles.labelActive]}
        numberOfLines={1}
      >
        {tab.label}
      </Text>
    </Pressable>
  );
}

function CenterTab({
  isActive,
  onPress,
}: {
  isActive: boolean;
  onPress: () => void;
}) {
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!isActive) {
      pulse.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.06,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [isActive, pulse]);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.centerItem, pressed && styles.pressed]}
      accessibilityRole="tab"
      accessibilityState={{ selected: isActive }}
    >
      {/* Recorte / arco da linha superior */}
      <View style={styles.centerArcBg} />
      <View style={styles.centerLineArc} />

      <Animated.View
        style={[
          styles.centerRing,
          isActive && styles.centerRingActive,
          { transform: [{ scale: pulse }] },
        ]}
      >
        <View style={[styles.centerInner, isActive && styles.centerInnerActive]}>
          <Ionicons
            name="person"
            size={26}
            color={isActive ? ACCENT : '#c8c8cc'}
          />
        </View>
      </Animated.View>
      <Text
        style={[styles.label, styles.centerLabel, isActive && styles.labelActive]}
        numberOfLines={1}
      >
        PERFIL
      </Text>
    </Pressable>
  );
}

export function BottomNav({ active, onChange, badges }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {/* Linha ciano contínua no topo */}
      <View style={styles.topLine} />

      <View style={styles.row}>
        {TABS.map((tab) =>
          tab.center ? (
            <CenterTab
              key={tab.id}
              isActive={active === tab.id}
              onPress={() => onChange(tab.id)}
            />
          ) : (
            <SideTab
              key={tab.id}
              tab={tab}
              isActive={active === tab.id}
              badge={badges?.[tab.id] ?? 0}
              onPress={() => onChange(tab.id)}
            />
          ),
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: '#121317',
    borderTopWidth: 0,
    position: 'relative',
  },
  topLine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: ACCENT,
    opacity: 0.85,
    shadowColor: ACCENT,
    shadowOpacity: 0.9,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
    elevation: 4,
    zIndex: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingTop: 10,
    minHeight: 64,
  },
  sideItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 4,
    gap: 4,
  },
  sideIconWrap: { position: 'relative', height: 28, justifyContent: 'center' },
  pressed: { opacity: 0.7 },
  label: {
    color: '#8e8e93',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  labelActive: { color: ACCENT },
  badge: {
    position: 'absolute',
    top: -4,
    right: -10,
    backgroundColor: colors.pink,
    borderRadius: 9,
    minWidth: 16,
    paddingHorizontal: 4,
    alignItems: 'center',
  },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },

  centerItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 4,
    zIndex: 3,
  },
  centerArcBg: {
    position: 'absolute',
    top: -18,
    width: 72,
    height: 36,
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    backgroundColor: '#121317',
  },
  centerLineArc: {
    position: 'absolute',
    top: -18,
    width: 72,
    height: 36,
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    borderWidth: 2,
    borderBottomWidth: 0,
    borderColor: ACCENT,
    shadowColor: ACCENT,
    shadowOpacity: 0.8,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
  },
  centerRing: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 2,
    borderColor: '#3a3a40',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -22,
    backgroundColor: '#121317',
  },
  centerRingActive: {
    borderColor: ACCENT,
    shadowColor: ACCENT,
    shadowOpacity: 0.95,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
    elevation: 10,
  },
  centerInner: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#1a1b20',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#2a2a30',
  },
  centerInnerActive: {
    borderColor: 'rgba(92,225,255,0.45)',
  },
  centerLabel: { marginTop: 4 },
});
