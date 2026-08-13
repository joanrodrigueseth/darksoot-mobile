import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAppTheme } from '../theme/ThemeContext';
import type { AppColors } from '../theme/colors';

export type HomeTab = 'messages' | 'minigame' | 'profile' | 'apps' | 'shop';

type TabDef = {
  id: HomeTab;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
};

const TABS: TabDef[] = [
  { id: 'messages', label: 'MENSAGENS', icon: 'chatbubble-ellipses-outline' },
  { id: 'minigame', label: 'MINIGAME', icon: 'play-outline' },
  { id: 'profile', label: 'PERFIL', icon: 'person-outline' },
  { id: 'apps', label: 'APPS', icon: 'grid-outline' },
  { id: 'shop', label: 'LOJA', icon: 'storefront-outline' },
];

const GLOW_SIZE = 58;
const ICON_SIZE = 26;

type Props = {
  active: HomeTab;
  onChange: (tab: HomeTab) => void;
  badges?: Partial<Record<HomeTab, number>>;
};

function NavTab({
  tab,
  isActive,
  badge,
  onPress,
  colors,
  styles,
  glowColors,
}: {
  tab: TabDef;
  isActive: boolean;
  badge: number;
  onPress: () => void;
  colors: AppColors;
  styles: ReturnType<typeof createStyles>;
  glowColors: [string, string, string];
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.tab, pressed && styles.pressed]}
      accessibilityRole="tab"
      accessibilityState={{ selected: isActive }}
    >
      {isActive ? (
        <LinearGradient
          colors={glowColors}
          locations={[0, 0.55, 1]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={styles.activeGlow}
          pointerEvents="none"
        />
      ) : null}

      <View style={styles.iconWrap}>
        <Ionicons
          name={tab.icon}
          size={ICON_SIZE}
          color={isActive ? colors.cyan : colors.textMuted}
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

export function BottomNav({ active, onChange, badges }: Props) {
  const insets = useSafeAreaInsets();
  const { colors, scheme } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const glowColors = useMemo((): [string, string, string] => {
    if (scheme === 'light') {
      return [
        'rgba(8, 145, 178, 0.28)',
        'rgba(8, 145, 178, 0.12)',
        'rgba(8, 145, 178, 0)',
      ];
    }
    return [
      'rgba(92, 225, 255, 0.34)',
      'rgba(92, 225, 255, 0.14)',
      'rgba(92, 225, 255, 0)',
    ];
  }, [scheme]);

  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      <View style={styles.topLine} />

      <View style={styles.row}>
        {TABS.map((tab) => (
          <NavTab
            key={tab.id}
            tab={tab}
            isActive={active === tab.id}
            badge={badges?.[tab.id] ?? 0}
            onPress={() => onChange(tab.id)}
            colors={colors}
            styles={styles}
            glowColors={glowColors}
          />
        ))}
      </View>
    </View>
  );
}

function createStyles(colors: AppColors) {
  return StyleSheet.create({
    wrap: {
      backgroundColor: colors.navBg,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
      position: 'relative',
      overflow: 'hidden',
    },
    topLine: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      height: StyleSheet.hairlineWidth,
      backgroundColor: colors.border,
      zIndex: 1,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'stretch',
      minHeight: 72,
      paddingTop: 8,
      paddingBottom: 2,
    },
    tab: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingBottom: 4,
      gap: 5,
      position: 'relative',
    },
    activeGlow: {
      position: 'absolute',
      width: GLOW_SIZE,
      height: GLOW_SIZE,
      borderRadius: GLOW_SIZE / 2,
      top: '50%',
      marginTop: -(GLOW_SIZE / 2) - 4,
      alignSelf: 'center',
    },
    iconWrap: {
      position: 'relative',
      height: 32,
      justifyContent: 'center',
      zIndex: 1,
    },
    pressed: { opacity: 0.7 },
    label: {
      color: colors.textMuted,
      fontSize: 10,
      fontWeight: '700',
      letterSpacing: 0.35,
      zIndex: 1,
    },
    labelActive: { color: colors.cyan },
    badge: {
      position: 'absolute',
      top: -5,
      right: -12,
      backgroundColor: colors.pink,
      borderRadius: 10,
      minWidth: 18,
      paddingHorizontal: 5,
      alignItems: 'center',
    },
    badgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  });
}
