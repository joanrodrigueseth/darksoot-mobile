import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { fetchContactProfile, type CharacterProfile } from '../api/client';
import { playCalling, stopCalling } from '../audio/sounds';
import {
  avatarGradient,
  initialsFromName,
} from '../characters/assets';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Call'>;

const ACCENT = '#5ce1ff';

export function CallScreen({ navigation, route }: Props) {
  const { contactId } = route.params;
  const insets = useSafeAreaInsets();
  const [profile, setProfile] = useState<CharacterProfile | null>(null);

  useEffect(() => {
    let alive = true;
    void fetchContactProfile(contactId)
      .then((data) => {
        if (alive) setProfile(data.profile);
      })
      .catch(() => {
        if (alive) {
          setProfile({
            id: contactId,
            name: contactId,
            displayName: contactId,
            status: '',
            phone: '',
            pronouns: '',
            zodiac: '',
            zodiacSymbol: '',
            bio: '',
            link: '',
            avatarKey: contactId,
            bannerKey: '',
            mediaKeys: [],
            unlocked: true,
          });
        }
      });
    return () => {
      alive = false;
    };
  }, [contactId]);

  useEffect(() => {
    void playCalling();
    return () => {
      void stopCalling();
    };
  }, []);

  const hangUp = () => {
    void stopCalling();
    navigation.goBack();
  };

  const name = profile?.displayName ?? '…';
  const colors = avatarGradient(profile?.avatarKey ?? contactId);

  return (
    <View style={[styles.wrap, { paddingTop: insets.top + 24 }]}>
      <LinearGradient
        colors={['#0a0c12', '#14161a', '#1a1020']}
        style={StyleSheet.absoluteFill}
      />

      <Text style={styles.hint}>Ligando…</Text>

      <View style={styles.avatarOuter}>
        <LinearGradient colors={colors} style={styles.avatar}>
          {profile ? (
            <Text style={styles.initials}>{initialsFromName(name)}</Text>
          ) : (
            <ActivityIndicator color="#fff" />
          )}
        </LinearGradient>
      </View>

      <Text style={styles.name}>{name}</Text>
      {profile?.phone ? <Text style={styles.phone}>{profile.phone}</Text> : null}

      <View style={[styles.actions, { paddingBottom: insets.bottom + 36 }]}>
        <Pressable
          onPress={hangUp}
          style={({ pressed }) => [styles.hangup, pressed && styles.pressed]}
          accessibilityLabel="Desligar"
        >
          <Ionicons name="call" size={32} color="#fff" />
        </Pressable>
        <Text style={styles.hangupLabel}>Desligar</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: '#0a0c12',
  },
  hint: {
    color: ACCENT,
    fontSize: 14,
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginTop: 24,
    marginBottom: 40,
  },
  avatarOuter: {
    width: 148,
    height: 148,
    borderRadius: 74,
    borderWidth: 3,
    borderColor: 'rgba(92,225,255,0.35)',
    overflow: 'hidden',
    marginBottom: 24,
  },
  avatar: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: '#fff',
    fontSize: 42,
    fontWeight: '700',
  },
  name: {
    color: '#fff',
    fontSize: 28,
    fontWeight: '600',
  },
  phone: {
    color: '#8e8e93',
    fontSize: 16,
    marginTop: 8,
  },
  actions: {
    marginTop: 'auto',
    alignItems: 'center',
    gap: 12,
  },
  hangup: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#e53935',
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '135deg' }],
  },
  hangupLabel: {
    color: '#c8c8cc',
    fontSize: 14,
  },
  pressed: { opacity: 0.8 },
});
