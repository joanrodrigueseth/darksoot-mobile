import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

type Props = {
  title: string;
  onBack?: () => void;
  tint?: string;
  right?: React.ReactNode;
  bg?: string;
  fg?: string;
  large?: boolean;
};

export function PhoneAppHeader({
  title,
  onBack,
  tint = '#1c1c1e',
  right,
  bg,
  fg = '#fff',
  large = false,
}: Props) {
  if (large) {
    return (
      <View style={[styles.largeWrap, { backgroundColor: bg ?? tint }]}>
        <View style={styles.largeTop}>
          {onBack ? (
            <Pressable onPress={onBack} hitSlop={10} style={styles.btn}>
              <Ionicons name="chevron-back" size={24} color={fg} />
            </Pressable>
          ) : (
            <View style={styles.btn} />
          )}
          <View style={styles.btn}>{right}</View>
        </View>
        <Text style={[styles.largeTitle, { color: fg }]} numberOfLines={1}>
          {title}
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.header, { backgroundColor: bg ?? tint }]}>
      {onBack ? (
        <Pressable onPress={onBack} hitSlop={10} style={styles.btn}>
          <Ionicons name="chevron-back" size={22} color={fg} />
        </Pressable>
      ) : (
        <View style={styles.btn} />
      )}
      <Text style={[styles.title, { color: fg }]} numberOfLines={1}>
        {title}
      </Text>
      <View style={styles.btn}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 4,
    paddingVertical: 4,
    minHeight: 44,
  },
  largeWrap: {
    paddingBottom: 8,
  },
  largeTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  largeTitle: {
    fontSize: 28,
    fontWeight: '800',
    paddingHorizontal: 16,
    marginTop: -2,
  },
  btn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '700',
  },
});
