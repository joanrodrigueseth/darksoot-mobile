import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import {
  avatarGradient,
  initialsFromName,
} from '../characters/assets';
import { colors } from '../theme/colors';

type Props = {
  name: string;
  status: string;
  contactId: string;
  onBack: () => void;
  onOpenProfile: () => void;
  onCall: () => void;
};

export function ChatHeader({
  name,
  status,
  contactId,
  onBack,
  onOpenProfile,
  onCall,
}: Props) {
  const gradient = avatarGradient(contactId);
  const initials = initialsFromName(name);

  return (
    <View style={styles.wrap}>
      <Pressable onPress={onBack} hitSlop={12} style={styles.back}>
        <Ionicons name="chevron-back" size={32} color={colors.text} />
      </Pressable>
      <Pressable onPress={onOpenProfile} style={styles.identity}>
        <LinearGradient colors={gradient} style={styles.avatar}>
          <Text style={styles.initials}>{initials}</Text>
        </LinearGradient>
        <View style={styles.meta}>
          <Text style={styles.name}>{name}</Text>
          <Text style={styles.status}>{status}</Text>
        </View>
      </Pressable>
      <View style={styles.actions}>
        <Pressable onPress={onCall} hitSlop={10} style={styles.actionBtn}>
          <Ionicons name="call-outline" size={26} color={colors.text} />
        </Pressable>
        <Pressable onPress={onOpenProfile} hitSlop={10} style={styles.actionBtn}>
          <Ionicons name="person-circle-outline" size={28} color={colors.text} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 12,
    backgroundColor: colors.header,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  back: { paddingHorizontal: 4 },
  identity: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  initials: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  meta: { flex: 1 },
  name: { color: colors.text, fontWeight: '700', fontSize: 19 },
  status: { color: colors.textMuted, fontSize: 14, marginTop: 2 },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingRight: 6,
  },
  actionBtn: {
    padding: 6,
  },
});
