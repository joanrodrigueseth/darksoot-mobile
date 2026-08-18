import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { updateDisplayName } from '../api/client';
import {
  loadProfile,
  saveProfile,
  type Attraction,
  type PlayerGender,
} from '../profile/storage';
import { notifyError } from '../notify/AppNotify';
import { formatApiError } from '../api/errors';
import { useI18n } from '../i18n/I18nContext';
import { setStoryPlayerName } from '../i18n/translate';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'PlayerSetup'>;

const ACCENT = '#5ce1ff';

export function PlayerSetupScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const [name, setName] = useState('');
  const [gender, setGender] = useState<PlayerGender | null>(null);
  const [attraction, setAttraction] = useState<Attraction | null>(null);
  const [saving, setSaving] = useState(false);

  const canContinue = useMemo(() => {
    return (
      name.trim().length >= 2 &&
      gender != null &&
      attraction != null &&
      !saving
    );
  }, [name, gender, attraction, saving]);

  const onContinue = async () => {
    if (!canContinue || !attraction || !gender) return;
    setSaving(true);
    try {
      const current = await loadProfile();
      const displayName = name.trim();
      await saveProfile({
        ...current,
        displayName,
        gender,
        attraction,
        setupComplete: true,
      });
      setStoryPlayerName(displayName);
      try {
        await updateDisplayName(displayName);
      } catch {
        // Offline / API lenta: segue com o nome local
      }
      navigation.replace('Inbox');
    } catch (e) {
      notifyError(
        t('error'),
        formatApiError(e, t('setup.saveFail')),
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.wrap}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          styles.inner,
          {
            paddingTop: 36,
            paddingBottom: insets.bottom + 24,
          },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.kicker}>{t('setup.kicker')}</Text>
        <Text style={styles.title}>{t('setup.title')}</Text>
        <Text style={styles.subtitle}>{t('setup.subtitle')}</Text>

        <Text style={styles.label}>{t('setup.name')}</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder={t('setup.namePlaceholder')}
          placeholderTextColor="#6a6a70"
          maxLength={24}
          autoCapitalize="words"
          autoCorrect={false}
          returnKeyType="done"
        />

        <Text style={[styles.label, styles.labelSpaced]}>{t('setup.youAre')}</Text>
        <View style={styles.row}>
          {([
            { id: 'man' as const, label: t('setup.man') },
            { id: 'woman' as const, label: t('setup.woman') },
          ]).map((opt) => {
            const active = gender === opt.id;
            return (
              <Pressable
                key={opt.id}
                onPress={() => setGender(opt.id)}
                style={({ pressed }) => [
                  styles.chip,
                  active && styles.chipActive,
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  style={[styles.chipText, active && styles.chipTextActive]}
                >
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.label, styles.labelSpaced]}>
          {t('setup.relate')}
        </Text>
        <View style={styles.row}>
          {([
            { id: 'men' as const, label: t('setup.men') },
            { id: 'women' as const, label: t('setup.women') },
          ]).map((opt) => {
            const active = attraction === opt.id;
            return (
              <Pressable
                key={opt.id}
                onPress={() => setAttraction(opt.id)}
                style={({ pressed }) => [
                  styles.chip,
                  active && styles.chipActive,
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  style={[styles.chipText, active && styles.chipTextActive]}
                >
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Pressable
          onPress={() => void onContinue()}
          disabled={!canContinue}
          style={({ pressed }) => [
            styles.continueBtn,
            !canContinue && styles.continueDisabled,
            pressed && canContinue && styles.pressed,
          ]}
        >
          <Text style={styles.continueText}>
            {saving ? t('profile.saving') : t('setup.continue')}
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#0c0e12' },
  inner: {
    flexGrow: 1,
    paddingHorizontal: 24,
  },
  kicker: {
    color: ACCENT,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 2,
  },
  title: {
    color: '#fff',
    fontSize: 28,
    fontWeight: '800',
    marginTop: 10,
    lineHeight: 34,
  },
  subtitle: {
    color: '#8e8e93',
    fontSize: 15,
    lineHeight: 22,
    marginTop: 10,
    marginBottom: 28,
  },
  label: {
    color: '#c8c8cc',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  labelSpaced: { marginTop: 22 },
  input: {
    backgroundColor: '#1c1c1e',
    borderWidth: 1,
    borderColor: '#2a2a32',
    borderRadius: 12,
    color: '#fff',
    fontSize: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  row: { flexDirection: 'row', gap: 10 },
  chip: {
    flex: 1,
    backgroundColor: '#1c1c1e',
    borderWidth: 1.5,
    borderColor: '#2a2a32',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  chipActive: {
    borderColor: ACCENT,
    backgroundColor: 'rgba(92,225,255,0.08)',
  },
  chipText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  chipTextActive: { color: ACCENT },
  continueBtn: {
    marginTop: 36,
    width: '100%',
    backgroundColor: ACCENT,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  continueDisabled: { opacity: 0.35 },
  continueText: {
    color: '#0a0a0c',
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  pressed: { opacity: 0.85 },
});
