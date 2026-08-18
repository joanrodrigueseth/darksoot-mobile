import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Fonts } from '../theme/fonts';
import { GemIcon } from './GemIcon';

export type ShopButtonVariant = 'buy' | 'apply' | 'active' | 'ghost';

type Props = {
  label: string;
  variant?: ShopButtonVariant;
  price?: number;
  onPress?: () => void;
  disabled?: boolean;
  compact?: boolean;
};

const ICONS: Record<ShopButtonVariant, keyof typeof Ionicons.glyphMap> = {
  buy: 'diamond',
  apply: 'color-wand-outline',
  active: 'checkmark-circle',
  ghost: 'eye-outline',
};

export function ShopButton({
  label,
  variant = 'apply',
  price,
  onPress,
  disabled,
  compact,
}: Props) {
  const filled = variant === 'buy' || variant === 'apply';
  const ink = filled && !disabled;
  const iconColor = variant === 'active' ? '#5ce1ff' : ink ? '#0a0a0c' : '#ffffff';

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || !onPress}
      style={({ pressed }) => [
        styles.btn,
        compact ? styles.compact : styles.full,
        filled ? styles.filled : styles.ghost,
        variant === 'active' && styles.active,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
      ]}
    >
      <View style={styles.row}>
        {variant === 'buy' && price != null ? (
          <>
            <Text
              style={[
                styles.text,
                compact ? styles.textSm : styles.textLg,
                styles.ink,
              ]}
            >
              {price}
            </Text>
            <GemIcon size={compact ? 14 : 18} />
          </>
        ) : (
          <>
            <Ionicons
              name={ICONS[variant]}
              size={compact ? 13 : 17}
              color={iconColor}
            />
            <Text
              style={[
                styles.text,
                compact ? styles.textSm : styles.textLg,
                ink ? styles.ink : styles.light,
                variant === 'active' && styles.activeText,
              ]}
            >
              {label}
            </Text>
          </>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  full: {
    height: 52,
    borderRadius: 16,
  },
  compact: {
    height: 36,
    borderRadius: 11,
  },
  filled: {
    backgroundColor: '#5ce1ff',
  },
  ghost: {
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  active: {
    backgroundColor: 'rgba(92,225,255,0.12)',
    borderColor: 'rgba(92,225,255,0.35)',
  },
  disabled: { opacity: 0.5 },
  pressed: { opacity: 0.82 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  text: {
    fontFamily: Fonts.semibold,
    letterSpacing: 0.25,
  },
  textSm: { fontSize: 12 },
  textLg: { fontSize: 15 },
  ink: { color: '#0a0a0c' },
  light: { color: '#fff' },
  activeText: { color: '#5ce1ff' },
});
